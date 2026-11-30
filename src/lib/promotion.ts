export type PromotionInput = { cost: number; normal: number; discount: number; minimum: number; target: number; stock: number };
export function calculatePromotion(input: PromotionInput) {
  const {cost, normal, discount, minimum, target, stock} = input;
  if (!Object.values(input).every(Number.isFinite) || cost < 0 || normal <= 0 || discount < 0 || discount >= 100 || minimum < 0 || minimum > 100 || target < 0 || !Number.isInteger(stock) || stock < 0) throw new Error("Revise os valores informados.");
  const priceCents = Math.round(Math.round(normal * 100) * (1 - discount / 100));
  if (priceCents <= 0) throw new Error("O preço promocional deve ser positivo.");
  const costCents = Math.round(cost * 100);
  const profitCents = priceCents - costCents;
  const margin = profitCents / priceCents * 100;
  const units = Math.ceil(Math.round(target * 100) / priceCents);
  return { price: priceCents / 100, profit: profitCents / 100, discountValue: (Math.round(normal * 100) - priceCents) / 100, margin, units, insufficientStock: units > stock, belowMinimum: margin < minimum };
}
