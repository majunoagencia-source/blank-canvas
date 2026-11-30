// Deterministic text templates (no AI). Placeholders are filled from the form.
export type AdInput = { product: string; benefit: string; price: string; channel: "instagram" | "whatsapp" | "marketplace"; cta: string };

export function buildAd(i: AdInput): string {
  const p = i.product.trim() || "seu produto";
  const b = i.benefit.trim();
  const price = i.price.trim() ? `Por ${i.price.trim()}` : "";
  const cta = i.cta.trim() || "Chama no direct para encomendar";
  if (i.channel === "whatsapp")
    return [`Oi! 💗 Tenho novidade: *${p}*.`, b && `${b}.`, price, `${cta}!`].filter(Boolean).join("\n");
  if (i.channel === "marketplace")
    return [`${p} — feito à mão`, b && `• ${b}`, price && `• ${price}`, "• Produção artesanal com acabamento cuidadoso", cta].filter(Boolean).join("\n");
  return [`✨ ${p} ✨`, "", b, "", price, `👉 ${cta}`, "", "#feitoamao #artesanato #encomendas"].filter((l, idx, a) => l !== "" || a[idx - 1] !== "").join("\n");
}

export type MessageKind = "orcamento" | "cobranca" | "posvenda" | "prazo" | "indisponivel";
export const MESSAGE_KINDS: { id: MessageKind; label: string }[] = [
  { id: "orcamento", label: "Enviar orçamento" },
  { id: "cobranca", label: "Lembrar pagamento" },
  { id: "posvenda", label: "Pós-venda" },
  { id: "prazo", label: "Informar prazo" },
  { id: "indisponivel", label: "Produto esgotado" },
];

export function buildMessage(kind: MessageKind, v: { client: string; product: string; value: string; date: string }) {
  const c = v.client.trim() || "tudo bem";
  const p = v.product.trim() || "seu pedido";
  const val = v.value.trim() || "[valor]";
  const d = v.date.trim() || "[data]";
  switch (kind) {
    case "orcamento":
      return `Oi, ${c}! Que alegria seu interesse 💗\nO orçamento de ${p} fica em ${val}. Posso reservar sua data? Garanto a vaga com 50% de sinal.`;
    case "cobranca":
      return `Oi, ${c}! Passando para lembrar com carinho do pagamento de ${p} (${val}), combinado para ${d}. Qualquer dúvida estou por aqui!`;
    case "posvenda":
      return `Oi, ${c}! Espero que tenha amado ${p} 🥰 Se puder, me manda uma foto ou um depoimento? Ajuda muito meu trabalho!`;
    case "prazo":
      return `Oi, ${c}! ${p} fica pronto em ${d}. Assim que finalizar te aviso com fotos 💗`;
    case "indisponivel":
      return `Oi, ${c}! ${p} esgotou nesta leva 😢 Posso te colocar na lista da próxima produção ou sugerir uma opção parecida?`;
  }
}

export type SellTodayInput = { product: string; stock: number; price: number; hasPhotos: boolean; hasClients: boolean };
export function buildSellTodayPlan(i: SellTodayInput): string[] {
  const p = i.product.trim() || "seu produto";
  const steps: string[] = [];
  if (!i.hasPhotos) steps.push(`Tire 3 fotos de ${p} com luz natural e ajuste no Estúdio de fotos.`);
  steps.push(`Publique ${p} nos stories com preço visível e uma chamada para o WhatsApp.`);
  if (i.hasClients) steps.push("Envie uma mensagem personalizada para 10 clientes que já compraram de você.");
  else steps.push("Peça para 5 pessoas próximas compartilharem seu story hoje.");
  if (i.stock >= 5) steps.push(`Com ${i.stock} unidades, crie uma oferta por tempo limitado no Criador de promoções.`);
  else if (i.stock > 0) steps.push(`Restam só ${i.stock} unidades: anuncie como "últimas unidades".`);
  else steps.push("Sem estoque: abra encomendas com data de entrega e sinal.");
  if (i.price > 0) steps.push(`Meta do dia: vender ${Math.max(1, Math.min(i.stock || 3, 3))} unidades.`);
  steps.push("No fim do dia, responda todos os contatos e registre quem pediu orçamento.");
  return steps;
}
