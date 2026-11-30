import { describe, expect, it } from "vitest";
import { buildAd, buildSellTodayPlan } from "@/lib/templates";
describe("Commercial templates", () => {
  const input = { product: "Caixa de doces", benefit: "Personalizada", price: "R$ 35,00", cta: "" };
  it("uses a WhatsApp reply instead of sending the customer to Instagram", () => {
    const text = buildAd({ ...input, channel: "whatsapp" });
    expect(text).toContain("Responda esta mensagem");
    expect(text).not.toContain("direct");
  });
  it("keeps a seller's explicit call to action", () => {
    expect(buildAd({ ...input, channel: "marketplace", cta: "Retire na loja" })).toContain(
      "Retire na loja",
    );
  });
  it("never claims remaining stock when the seller has none", () => {
    const text = buildSellTodayPlan({
      product: "Caixa",
      stock: 0,
      price: 10,
      hasPhotos: true,
      hasClients: false,
    }).join("\n");
    expect(text).toContain("Sem estoque: abra encomendas");
    expect(text).not.toContain("últimas unidades");
  });
});
