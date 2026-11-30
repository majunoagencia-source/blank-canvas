import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { ensureProfile } from "@/lib/profile";
function setup(results: unknown[]) {
  const maybeSingle = vi.fn();
  results.forEach((value) => maybeSingle.mockResolvedValueOnce(value));
  const upsert = vi.fn().mockResolvedValue({ error: null });
  const eq = vi.fn().mockReturnValue({ maybeSingle });
  const sb = {
    from: vi.fn().mockReturnValue({ select: () => ({ eq }), upsert }),
  } as unknown as SupabaseClient;
  return { sb, upsert, eq };
}
describe("Profile initialization", () => {
  it("keeps an existing profile and its credits unchanged", async () => {
    const profile = { id: "alice", full_name: "Nome salvo", credits: 20 };
    const { sb, upsert } = setup([{ data: profile, error: null }]);
    expect(await ensureProfile(sb, { id: "alice" } as User)).toEqual(profile);
    expect(upsert).not.toHaveBeenCalled();
  });
  it("creates only display fields and ignores metadata credits and roles", async () => {
    const { sb, upsert, eq } = setup([
      { data: null, error: null },
      { data: { id: "alice", credits: 0 }, error: null },
    ]);
    await ensureProfile(sb, {
      id: "alice",
      user_metadata: { full_name: " Alice ", credits: 999, role: "admin" },
    } as unknown as User);
    expect(upsert).toHaveBeenCalledWith(
      { id: "alice", full_name: "Alice" },
      { onConflict: "id", ignoreDuplicates: true },
    );
    expect(eq).toHaveBeenCalledWith("id", "alice");
  });
  it("does not attempt writes when profile lookup fails", async () => {
    const { sb, upsert } = setup([{ data: null, error: new Error("offline") }]);
    await expect(ensureProfile(sb, { id: "alice" } as User)).rejects.toThrow("offline");
    expect(upsert).not.toHaveBeenCalled();
  });
});
