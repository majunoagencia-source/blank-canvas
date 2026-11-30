import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Profile } from "@/lib/supabase";
// Only display metadata is copied. Credits and authorization are never client inputs.
export async function ensureProfile(
  sb: Pick<SupabaseClient, "from">,
  user: User,
): Promise<Profile> {
  const read = () =>
    sb
      .from("profiles")
      .select("id,full_name,business_name,segment,city,credits,onboarded")
      .eq("id", user.id)
      .maybeSingle();
  const initial = await read();
  if (initial.error) throw initial.error;
  if (initial.data) return initial.data as Profile;
  const name: unknown = user.user_metadata?.["full_name"];
  const { error } = await sb
    .from("profiles")
    .upsert(
      { id: user.id, full_name: typeof name === "string" ? name.trim().slice(0, 120) : null },
      { onConflict: "id", ignoreDuplicates: true },
    );
  if (error) throw error;
  // Re-read also handles another tab creating the profile concurrently.
  const created = await read();
  if (created.error || !created.data) throw created.error ?? new Error("Perfil não disponível");
  return created.data as Profile;
}
