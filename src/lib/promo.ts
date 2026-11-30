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
  if (!Number.isFinite(i.price) || !(i.price > 0))
    e.push("Informe um preço normal maior que zero.");
  if (!Number.isFinite(i.cost) || !(i.cost >= 0)) e.push("O custo não pode ser negativo.");
  if (!(i.discountPct >= 0 && i.discountPct < 100)) e.push("O desconto deve ficar entre 0% e 99%.");
  if (!(i.minMarginPct >= 0 && i.minMarginPct < 100))
    e.push("A margem mínima deve ficar entre 0% e 99%.");
  if (!(Number.isInteger(i.stock) && i.stock >= 0)) e.push("O estoque deve ser um número inteiro.");
  if (!(Number.isInteger(i.plannedUnits) && i.plannedUnits >= 0))
    e.push("As unidades planejadas devem ser um número inteiro.");
  if (
    [i.price, i.cost].some(
      (value) =>
        Number.isFinite(value) && Math.abs(value * 100 - Math.round(value * 100)) > 0.00001,
    )
  )
    e.push("Informe preço e custo com até duas casas decimais.");
  if (
    [i.price, i.cost].some((value) => !Number.isSafeInteger(Math.round(value * 100))) ||
    !Number.isSafeInteger(i.stock) ||
    !Number.isSafeInteger(i.plannedUnits)
  )
    e.push("Os valores informados excedem o limite de cálculo seguro.");
  if (
    Number.isFinite(i.price) &&
    Number.isFinite(i.cost) &&
    Math.max(i.price, i.cost) * 100 * Math.min(i.stock, i.plannedUnits) > Number.MAX_SAFE_INTEGER
  )
    e.push("O total informado excede o limite de cálculo seguro.");
  return e;
}

export function calculatePromo(i: PromoInput): PromoResult {
  const errors = validatePromo(i);
  if (errors.length)
    return {
      promoPrice: 0,
      unitProfit: 0,
      marginPct: 0,
      meetsMinMargin: false,
      maxDiscountPct: 0,
      minPromoPrice: 0,
      sellableUnits: 0,
      limitedByStock: false,
      revenue: 0,
      totalProfit: 0,
      errors,
    };
  const priceCents = Math.round(i.price * 100);
  const costCents = Math.round(i.cost * 100);
  const promoCents = Math.round(priceCents * (1 - i.discountPct / 100));
  const profitCents = promoCents - costCents;
  // A minimum price is rounded UP, otherwise one cent can violate the margin.
  const minimumCents = Math.max(1, Math.ceil(costCents / (1 - i.minMarginPct / 100) - 1e-8));
  if (!Number.isSafeInteger(minimumCents))
    return {
      promoPrice: 0,
      unitProfit: 0,
      marginPct: 0,
      meetsMinMargin: false,
      maxDiscountPct: 0,
      minPromoPrice: 0,
      sellableUnits: 0,
      limitedByStock: false,
      revenue: 0,
      totalProfit: 0,
      errors: ["A margem informada excede o limite de cálculo seguro."],
    };
  const sellableUnits = Math.min(i.plannedUnits, i.stock);
  return {
    promoPrice: promoCents / 100,
    unitProfit: profitCents / 100,
    marginPct: promoCents > 0 ? round2((profitCents / promoCents) * 100) : 0,
    meetsMinMargin: promoCents >= minimumCents,
    maxDiscountPct: Math.max(
      0,
      Math.min(99.9, Math.floor((1 - minimumCents / priceCents) * 1000 + 1e-8) / 10),
    ),
    minPromoPrice: minimumCents / 100,
    sellableUnits,
    limitedByStock: i.plannedUnits > i.stock,
    revenue: (promoCents * sellableUnits) / 100,
    totalProfit: (profitCents * sellableUnits) / 100,
    errors,
  };
}

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
