// Deterministic promotion maths. All money values in BRL, rounded to cents.
export type PromoInput = {
  cost: number; // custo unitário
  price: number; // preço normal
  discountPct: number; // desconto desejado (0-100)
  minMarginPct: number; // margem mínima sobre o preço promocional (0-99)
  stock: number; // unidades em estoque
  plannedUnits: number; // unidades que deseja vender na promoção
};

export type PromoResult = {
  promoPrice: number;
  unitProfit: number;
  marginPct: number;
  meetsMinMargin: boolean;
  maxDiscountPct: number;
  minPromoPrice: number;
  sellableUnits: number;
  limitedByStock: boolean;
  revenue: number;
  totalProfit: number;
  errors: string[];
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function validatePromo(i: PromoInput): string[] {
  const e: string[] = [];
  if (!(i.price > 0)) e.push("Informe um preço normal maior que zero.");
  if (!(i.cost >= 0)) e.push("O custo não pode ser negativo.");
  if (!(i.discountPct >= 0 && i.discountPct < 100)) e.push("O desconto deve ficar entre 0% e 99%.");
  if (!(i.minMarginPct >= 0 && i.minMarginPct < 100)) e.push("A margem mínima deve ficar entre 0% e 99%.");
  if (!(Number.isInteger(i.stock) && i.stock >= 0)) e.push("O estoque deve ser um número inteiro.");
  if (!(Number.isInteger(i.plannedUnits) && i.plannedUnits >= 0))
    e.push("As unidades planejadas devem ser um número inteiro.");
  return e;
}

export function calculatePromo(i: PromoInput): PromoResult {
  const errors = validatePromo(i);
  const promoPrice = round2(i.price * (1 - i.discountPct / 100));
  const unitProfit = round2(promoPrice - i.cost);
  const marginPct = promoPrice > 0 ? round2((unitProfit / promoPrice) * 100) : 0;
  // Smallest price that still keeps the minimum margin: cost / (1 - m)
  const minPromoPrice = round2(i.cost / (1 - i.minMarginPct / 100));
  const maxDiscountPct = i.price > 0 ? Math.max(0, Math.floor((1 - minPromoPrice / i.price) * 1000) / 10) : 0;
  const sellableUnits = Math.max(0, Math.min(i.plannedUnits, i.stock));
  return {
    promoPrice,
    unitProfit,
    marginPct,
    meetsMinMargin: promoPrice >= minPromoPrice,
    maxDiscountPct,
    minPromoPrice,
    sellableUnits,
    limitedByStock: i.plannedUnits > i.stock,
    revenue: round2(promoPrice * sellableUnits),
    totalProfit: round2(unitProfit * sellableUnits),
    errors,
  };
}

export const brl = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
