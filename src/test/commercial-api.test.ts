import { describe, expect, it, vi } from "vitest";
import {
  ApiError,
  isAdmin,
  parseGeneration,
  providerText,
} from "../../supabase/functions/_shared/domain";
import {
  runGeneration,
  type GenerationServices,
} from "../../supabase/functions/_shared/generation";
const request = {
  requestId: "92cb3414-7089-4f3a-b4b5-4a752eb08101",
  tool: "anuncio" as const,
  input: { product: "Caixa", channel: "instagram" },
};
function services(): GenerationServices {
  return {
    reserve: vi.fn().mockResolvedValue({ state: "pending", reused: false }),
    generate: vi.fn().mockResolvedValue("Texto real"),
    finish: vi.fn().mockResolvedValue({ state: "completed", output: { text: "Texto real" } }),
  };
}
describe("Secure AI generation", () => {
  it("ignores client-supplied identity, credit cost and model", () => {
    expect(
      parseGeneration({
        ...request,
        userId: "other",
        cost: 0,
        model: "other",
        input: { ...request.input, credits: 999 },
      }),
    ).toEqual(request);
  });
  it("rejects invalid tools, IDs and unbounded input", () => {
    expect(() => parseGeneration({ ...request, tool: "sql" })).toThrow();
    expect(() => parseGeneration({ ...request, requestId: "not-an-id" })).toThrow();
    expect(() => parseGeneration({ ...request, input: { product: "x".repeat(5000) } })).toThrow();
  });
  it("does not grant admin access from user metadata", () => {
    expect(
      isAdmin({ user_metadata: { role: "admin" } } as unknown as Parameters<typeof isAdmin>[0]),
    ).toBe(false);
    expect(isAdmin({ app_metadata: { role: "admin" } })).toBe(true);
    expect(isAdmin({ app_metadata: { role: "admin" }, is_anonymous: true })).toBe(false);
  });
  it("returns the completed response for an idempotent replay without calling AI", async () => {
    const s = services();
    vi.mocked(s.reserve).mockResolvedValue({
      state: "completed",
      reused: true,
      output: { text: "Original" },
    });
    expect(await runGeneration(request, s)).toEqual({ text: "Original", reused: true });
    expect(s.generate).not.toHaveBeenCalled();
  });
  it("does not run another provider request while a reservation is pending", async () => {
    const s = services();
    vi.mocked(s.reserve).mockResolvedValue({ state: "pending", reused: true });
    await expect(runGeneration(request, s)).rejects.toMatchObject({
      status: 409,
      code: "GENERATION_PENDING",
    });
    expect(s.generate).not.toHaveBeenCalled();
  });
  it("refunds on provider failure and reports only a safe code", async () => {
    const s = services();
    vi.mocked(s.generate).mockRejectedValue(new Error("sensitive upstream detail"));
    vi.mocked(s.finish).mockResolvedValue({ state: "failed" });
    await expect(runGeneration(request, s)).rejects.toMatchObject({
      code: "GENERATION_FAILED_REFUNDED",
    });
    expect(s.finish).toHaveBeenCalledWith(request.requestId, null, "PROVIDER_ERROR");
  });
  it("reconciles a completion whose network response was lost without refunding a success", async () => {
    const s = services();
    vi.mocked(s.finish)
      .mockRejectedValueOnce(new Error("network lost"))
      .mockResolvedValueOnce({ state: "completed", output: { text: "Original saved response" } });
    expect(await runGeneration(request, s)).toEqual({
      text: "Original saved response",
      reused: true,
    });
  });
  it("does not promise a refund before it is confirmed", async () => {
    const s = services();
    vi.mocked(s.generate).mockRejectedValue(new ApiError(503, "PROVIDER_ERROR"));
    vi.mocked(s.finish).mockRejectedValue(new Error("database unavailable"));
    await expect(runGeneration(request, s)).rejects.toMatchObject({ code: "GENERATION_PENDING" });
  });
  it("rejects empty or malformed provider results", () => {
    expect(() => providerText({ choices: [] })).toThrow();
    expect(() => providerText({ choices: [{ message: { content: "" } }] })).toThrow();
    expect(providerText({ choices: [{ message: { content: " Texto real " } }] })).toBe(
      "Texto real",
    );
  });
});
