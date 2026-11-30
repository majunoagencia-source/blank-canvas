import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import {
  ApiError,
  isAdmin,
  parseGeneration,
  providerText,
  promptContext,
  record,
  systemPrompt,
  uuid,
} from "../_shared/domain.ts";
import { runGeneration, type Reservation } from "../_shared/generation.ts";
const env = (name: string) => Deno.env.get(name) ?? "";
const origins = (
  env("APP_ALLOWED_ORIGINS") ||
  "https://criarte-vendas.lovable.app,https://id-preview--4d9f84b3-528c-4ec0-aa5e-a75bc67b5ceb.lovable.app,http://localhost:5173,http://127.0.0.1:5173,http://127.0.0.1:5174"
)
  .split(",")
  .map((value) => value.trim());
const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false, autoRefreshToken: false },
});
const ready = () => Boolean(env("LOVABLE_API_KEY") && env("LOVABLE_AI_MODEL"));
async function jsonBody(req: Request) {
  if (!req.body) throw new ApiError(400, "INVALID_REQUEST");
  const reader = req.body.getReader();
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 24000) {
      await reader.cancel();
      throw new ApiError(413, "INPUT_TOO_LONG");
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    return record(JSON.parse(new TextDecoder().decode(bytes)));
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "INVALID_JSON");
  }
}
async function rpc(name: string, args: Record<string, unknown>) {
  const { data, error } = await db.rpc(name, args);
  if (error) {
    const code = error.message.includes("INSUFFICIENT_CREDITS")
      ? "INSUFFICIENT_CREDITS"
      : error.message.includes("RATE_LIMIT")
        ? "RATE_LIMIT"
        : error.message.includes("REQUEST_CONFLICT")
          ? "REQUEST_CONFLICT"
          : "DATABASE_ERROR";
    throw new ApiError(
      code === "INSUFFICIENT_CREDITS"
        ? 402
        : code === "RATE_LIMIT"
          ? 429
          : code === "REQUEST_CONFLICT"
            ? 409
            : 503,
      code,
    );
  }
  return data;
}
Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    Vary: "Origin",
    "Access-Control-Allow-Headers": "authorization,apikey,content-type,x-client-info",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  };
  if (origin && origins.includes(origin)) headers["Access-Control-Allow-Origin"] = origin;
  const send = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { status, headers });
  if (origin && !origins.includes(origin)) return send({ error: "ORIGIN_NOT_ALLOWED" }, 403);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method === "GET") return send({ aiConfigured: ready(), creditCost: 1 });
  if (req.method !== "POST") return send({ error: "METHOD_NOT_ALLOWED" }, 405);
  try {
    const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) throw new ApiError(401, "AUTH_REQUIRED");
    const {
      data: { user },
      error,
    } = await db.auth.getUser(token);
    if (error || !user || user.is_anonymous) throw new ApiError(401, "AUTH_REQUIRED");
    const body = await jsonBody(req),
      action = body["action"];
    if (action === "generate") {
      const request = parseGeneration(body);
      if (!ready()) throw new ApiError(503, "AI_NOT_CONFIGURED");
      await rpc("expire_generation_reservations", { p_user_id: user.id });
      const result = await runGeneration(request, {
        reserve: async (value) =>
          (await rpc("reserve_generation", {
            p_user_id: user.id,
            p_request_id: value.requestId,
            p_tool: value.tool,
            p_input: value.input,
            p_cost: 1,
          })) as Reservation,
        finish: async (id, output, code) =>
          (await rpc("finish_generation", {
            p_user_id: user.id,
            p_request_id: id,
            p_output: output,
            p_error_code: code,
          })) as Reservation,
        generate: async (value) => {
          const [profile, business] = await Promise.all([
            db
              .from("profiles")
              .select("business_name,segment,city")
              .eq("id", user.id)
              .maybeSingle(),
            db
              .from("business_profiles")
              .select("audience,communication_style,description")
              .eq("user_id", user.id)
              .maybeSingle(),
          ]);
          if (profile.error || business.error) throw new ApiError(503, "PROFILE_UNAVAILABLE");
          const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
            method: "POST",
            signal: AbortSignal.timeout(45000),
            headers: {
              Authorization: `Bearer ${env("LOVABLE_API_KEY")}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              model: env("LOVABLE_AI_MODEL"),
              stream: false,
              max_tokens: 1800,
              messages: [
                { role: "system", content: systemPrompt(value.tool) },
                {
                  role: "user",
                  content: JSON.stringify({
                    input: value.input,
                    business: promptContext(business.data),
                    profile: promptContext(profile.data),
                  }),
                },
              ],
            }),
          });
          if (!response.ok)
            throw new ApiError(
              503,
              response.status === 429 ? "PROVIDER_RATE_LIMIT" : "PROVIDER_UNAVAILABLE",
            );
          return providerText(await response.json());
        },
      });
      return send({ ...result, requestId: request.requestId });
    }
    if (!isAdmin(user)) throw new ApiError(403, "ADMIN_REQUIRED");
    if (action === "admin-summary") {
      const [profiles, plans, usage, subscriptions] = await Promise.all([
        db
          .from("profiles")
          .select("id,full_name,business_name,credits,onboarded,created_at")
          .order("created_at", { ascending: false })
          .limit(100),
        db.from("plans").select("*").order("id"),
        db
          .from("usage_logs")
          .select("id,tool,credits,created_at")
          .order("created_at", { ascending: false })
          .limit(100),
        db
          .from("subscriptions")
          .select("id,user_id,plan_id,status,created_at")
          .order("created_at", { ascending: false })
          .limit(100),
      ]);
      if ([profiles, plans, usage, subscriptions].some((result) => result.error))
        throw new ApiError(503, "DATABASE_ERROR");
      return send({
        profiles: profiles.data,
        plans: plans.data,
        usage: usage.data,
        subscriptions: subscriptions.data,
        aiConfigured: ready(),
      });
    }
    if (action === "admin-grant") {
      const amount = body["amount"],
        reason = body["reason"];
      if (
        typeof amount !== "number" ||
        !Number.isInteger(amount) ||
        amount < 1 ||
        amount > 100000 ||
        typeof reason !== "string" ||
        reason.trim().length < 3 ||
        reason.length > 200
      )
        throw new ApiError(400, "INVALID_GRANT");
      const balance = await rpc("admin_grant_credits", {
        p_actor_id: user.id,
        p_user_id: uuid(body["userId"]),
        p_amount: amount,
        p_request_id: uuid(body["requestId"]),
        p_reason: reason,
      });
      return send({ balance });
    }
    if (action === "admin-plan") {
      const id = body["id"],
        name = body["name"],
        price = body["price_cents"],
        credits = body["monthly_credits"],
        enabled = body["enabled"];
      if (
        typeof id !== "string" ||
        !/^[-a-z0-9]{1,50}$/.test(id) ||
        typeof name !== "string" ||
        !name.trim() ||
        name.length > 100 ||
        typeof price !== "number" ||
        !Number.isInteger(price) ||
        price < 0 ||
        price > 100000000 ||
        typeof credits !== "number" ||
        !Number.isInteger(credits) ||
        credits < 0 ||
        credits > 1000000 ||
        typeof enabled !== "boolean"
      )
        throw new ApiError(400, "INVALID_PLAN");
      const { data, error } = await db
        .from("plans")
        .update({ name: name.trim(), price_cents: price, monthly_credits: credits, enabled })
        .eq("id", id)
        .select("id");
      if (error || !data?.length) throw new ApiError(400, "PLAN_UPDATE_FAILED");
      return send({ success: true });
    }
    throw new ApiError(400, "INVALID_ACTION");
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500;
    return send({ error: error instanceof ApiError ? error.code : "INTERNAL_ERROR" }, status);
  }
});
