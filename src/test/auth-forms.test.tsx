import type { ComponentType } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Route as SignupRoute } from "@/routes/cadastro";
import { Route as PasswordRoute } from "@/routes/redefinir-senha";
const mocks = vi.hoisted(() => ({
  signup: vi.fn(),
  resend: vi.fn(),
  update: vi.fn(),
  navigate: vi.fn(),
  user: { id: "alice" } as { id: string } | null,
}));
vi.mock("@/components/criarte/AppShell", () => ({
  AuthCard: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SupabasePending: () => null,
}));
vi.mock("@tanstack/react-router", async (importOriginal) => {
  const original = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...original,
    useNavigate: () => mocks.navigate,
    Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  };
});
vi.mock("@/lib/supabase", () => ({
  isSupabaseConfigured: true,
  getSupabase: () => ({
    auth: { signUp: mocks.signup, resend: mocks.resend, updateUser: mocks.update },
  }),
}));
vi.mock("@/hooks/use-auth", () => ({ useAuth: () => ({ user: mocks.user, loading: false }) }));
const Signup = SignupRoute.options.component as ComponentType;
const Password = PasswordRoute.options.component as ComponentType;
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  mocks.user = { id: "alice" };
});
function fillSignup() {
  fireEvent.change(screen.getByLabelText("Nome"), { target: { value: "Alice" } });
  fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "alice@example.invalid" } });
  fireEvent.change(screen.getByLabelText("Senha"), { target: { value: "test-password-example" } });
}
describe("Account forms", () => {
  it("handles offline signup and allows retry without an unhandled rejection", async () => {
    mocks.signup.mockRejectedValue(new Error("offline"));
    render(<Signup />);
    fillSignup();
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await screen.findByText("Não foi possível conectar. Tente novamente.");
    expect(screen.getByRole("button", { name: "Criar conta" })).toBeEnabled();
  });
  it("navigates to the profile when signup returns an authenticated session", async () => {
    mocks.signup.mockResolvedValue({ data: { session: { user: { id: "alice" } } }, error: null });
    render(<Signup />);
    fillSignup();
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith({ to: "/perfil" }));
  });
  it("resends confirmation only to the email used in the successful signup request", async () => {
    mocks.signup.mockResolvedValue({ data: { session: null }, error: null });
    mocks.resend.mockResolvedValue({ error: null });
    render(<Signup />);
    fillSignup();
    fireEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await screen.findByText("Confira seu e-mail para confirmar a conta.");
    fireEvent.change(screen.getByLabelText("E-mail"), {
      target: { value: "changed@example.invalid" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Reenviar confirmação por e-mail" }));
    await waitFor(() =>
      expect(mocks.resend).toHaveBeenCalledWith(
        expect.objectContaining({ email: "alice@example.invalid", type: "signup" }),
      ),
    );
  });
  it("requires matching passwords before making a request", async () => {
    render(<Password />);
    fireEvent.change(screen.getByLabelText("Nova senha"), {
      target: { value: "test-password-one" },
    });
    fireEvent.change(screen.getByLabelText("Confirme a nova senha"), {
      target: { value: "test-password-two" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar senha" }));
    await screen.findByText("As senhas precisam ser iguais.");
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("keeps password reset disabled without a session", () => {
    mocks.user = null;
    render(<Password />);
    expect(screen.getByRole("button", { name: "Salvar senha" })).toBeDisabled();
  });
});
