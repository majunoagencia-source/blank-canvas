import { act, render, screen, waitFor, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
const mock = vi.hoisted(() => ({
  listener: null as null | ((event: string, session: unknown) => void),
  profile: vi.fn(),
  getUser: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: true,
  getSupabase: () => ({
    auth: {
      onAuthStateChange: (fn: typeof mock.listener) => {
        mock.listener = fn;
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      },
      getUser: mock.getUser,
      signOut: mock.signOut,
    },
    from: () => ({
      select: () => ({
        eq: (_key: string, id: string) => ({ maybeSingle: () => mock.profile(id) }),
      }),
    }),
  }),
}));
function Probe() {
  const auth = useAuth();
  return (
    <div>
      {auth.loading ? "loading" : "ready"}|{auth.user?.id ?? "guest"}|
      {auth.profile?.full_name ?? "no-profile"}|{auth.profileError}
    </div>
  );
}
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
describe("Session isolation", () => {
  it("ignores a profile response received after sign out", async () => {
    let resolve!: (value: unknown) => void;
    mock.getUser.mockResolvedValue({ data: { user: { id: "alice" } }, error: null });
    mock.profile.mockImplementation(
      () =>
        new Promise((r) => {
          resolve = r;
        }),
    );
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() => expect(mock.profile).toHaveBeenCalled());
    act(() => mock.listener!("SIGNED_OUT", null));
    await act(async () => {
      resolve({ data: { id: "alice", full_name: "Alice" }, error: null });
    });
    expect(screen.getByText(/ready\|guest\|no-profile/)).toBeInTheDocument();
    expect(screen.queryByText(/Alice/)).not.toBeInTheDocument();
  });
  it("finishes loading even when session verification rejects", async () => {
    mock.getUser.mockRejectedValue(new Error("offline"));
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByText(/ready\|guest/)).toBeInTheDocument());
    expect(screen.getByText(/Não foi possível verificar/)).toBeInTheDocument();
  });
});
