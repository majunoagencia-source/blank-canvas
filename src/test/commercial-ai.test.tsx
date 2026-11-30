import { webcrypto } from "node:crypto";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CommercialAI } from "@/components/criarte/CommercialAI";
import { CommercialError } from "@/lib/commercial-api";
const mocks = vi.hoisted(() => ({
  request: vi.fn(),
  refresh: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/lib/commercial-api", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/commercial-api")>();
  return { ...original, commercialRequest: mocks.request };
});
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { id: "alice" }, refreshProfile: mocks.refresh }),
}));
vi.mock("@/components/criarte/CopyBox", () => ({
  CopyBox: ({ text }: { text: string }) => <p>{text}</p>,
}));
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});
describe("AI interface", () => {
  it("does not offer paid generation when the backend is not configured", async () => {
    mocks.request.mockResolvedValue({ aiConfigured: false });
    render(<CommercialAI tool="anuncio" input={{ product: "Caixa", channel: "instagram" }} />);
    await screen.findByText(
      "A IA ainda não está disponível. Os modelos gratuitos continuam funcionando.",
    );
    expect(screen.queryByRole("button", { name: /Gerar com IA/ })).not.toBeInTheDocument();
  });
  it("reuses the request ID after a network failure instead of requesting another debit", async () => {
    vi.stubGlobal("crypto", webcrypto);
    mocks.request
      .mockResolvedValueOnce({ aiConfigured: true })
      .mockRejectedValueOnce(new CommercialError("NETWORK_ERROR"))
      .mockResolvedValueOnce({ text: "Resultado confirmado" });
    render(<CommercialAI tool="anuncio" input={{ product: "Caixa", channel: "instagram" }} />);
    const button = await screen.findByRole("button", { name: /Gerar com IA/ });
    fireEvent.click(button);
    await screen.findByText("Não foi possível concluir a solicitação. Tente novamente.");
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    await screen.findByText("Resultado confirmado");
    const first = mocks.request.mock.calls[1]?.[0],
      retry = mocks.request.mock.calls[2]?.[0];
    expect(first.requestId).toBe(retry.requestId);
    expect(first.action).toBe("generate");
    expect(mocks.refresh).toHaveBeenCalled();
  });
});
