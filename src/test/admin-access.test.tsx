import type { ComponentType } from "react";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Route } from "@/routes/administracao";
const mocks = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    loading: false,
    user: { id: "alice", app_metadata: {}, user_metadata: { role: "admin" } },
  }),
}));
vi.mock("@/components/criarte/AppShell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PageTitle: () => null,
}));
vi.mock("@/lib/commercial-api", () => ({ commercialRequest: mocks.request }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
it("does not open administration for a role forged in user_metadata", () => {
  const Page = Route.options.component as ComponentType;
  render(<Page />);
  expect(screen.getByRole("alert")).toHaveTextContent("Sua conta não tem permissão");
  expect(mocks.request).not.toHaveBeenCalled();
});
