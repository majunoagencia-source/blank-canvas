import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SavedLibrary } from "@/components/criarte/SavedLibrary";
const mocks = vi.hoisted(() => ({
  range: vi.fn(),
  eq: vi.fn(),
  update: vi.fn(),
  success: vi.fn(),
  failure: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.failure } }));
vi.mock("@/lib/supabase", () => ({
  getSupabase: () => ({
    from: () => ({
      select: () => {
        const chain = {
          eq: (key: string, value: string) => {
            mocks.eq(key, value);
            return chain;
          },
          order: () => chain,
          range: mocks.range,
        };
        return chain;
      },
      update: mocks.update,
    }),
  }),
}));
const entry = {
  id: "first",
  title: "Meu anúncio",
  tool: "Anúncio",
  content: "Texto original",
  created_at: "2026-11-30T10:00:00Z",
};
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
describe("Saved library", () => {
  it("paginates with account filter and offers retry after failure", async () => {
    mocks.range
      .mockResolvedValueOnce({
        data: Array.from({ length: 21 }, (_, index) => ({ ...entry, id: String(index) })),
        error: null,
      })
      .mockResolvedValueOnce({ data: null, error: { message: "offline" } })
      .mockResolvedValueOnce({ data: [], error: null });
    render(<SavedLibrary userId="alice" />);
    await waitFor(() => expect(screen.getAllByText("Meu anúncio")).toHaveLength(20));
    expect(mocks.eq).toHaveBeenCalledWith("user_id", "alice");
    expect(mocks.range).toHaveBeenCalledWith(0, 20);
    fireEvent.click(screen.getByRole("button", { name: "Próxima" }));
    await screen.findByText("Não foi possível carregar seus conteúdos.");
    expect(mocks.range).toHaveBeenCalledWith(20, 40);
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    await screen.findByText("Nenhum conteúdo salvo nesta página.");
  });
  it("does not claim success when an update affects no rows", async () => {
    mocks.range.mockResolvedValue({ data: [entry], error: null });
    const select = vi.fn().mockResolvedValue({ data: [], error: null });
    const chain = { eq: vi.fn().mockReturnThis(), select };
    mocks.update.mockReturnValue(chain);
    render(<SavedLibrary userId="alice" />);
    await screen.findByText("Meu anúncio");
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByLabelText("Texto"), { target: { value: "Texto alterado" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar alterações" }));
    await waitFor(() => expect(mocks.failure).toHaveBeenCalled());
    expect(mocks.success).not.toHaveBeenCalled();
    expect(chain.eq).toHaveBeenCalledWith("user_id", "alice");
    expect(chain.eq).toHaveBeenCalledWith("id", "first");
    expect(screen.getByLabelText("Texto")).toHaveValue("Texto alterado");
  });
});
