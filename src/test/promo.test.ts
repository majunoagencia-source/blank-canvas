import { describe, expect, it } from "vitest";
import { calculatePromo } from "@/lib/promo";

const base = { cost: 20, price: 50, discountPct: 20, minMarginPct: 30, stock: 10, plannedUnits: 5 };

describe("calculadora de promoções", () => {
  it("aplica o desconto sobre o preço normal", () => {
    const r = calculatePromo(base);
    expect(r.promoPrice).toBe(40);
    expect(r.unitProfit).toBe(20);
    expect(r.marginPct).toBe(50);
  });

  it("bloqueia promoção abaixo da margem mínima", () => {
    const r = calculatePromo({ ...base, discountPct: 50 }); // 25 -> margem 20%
    expect(r.marginPct).toBe(20);
    expect(r.meetsMinMargin).toBe(false);
  });

  it("calcula o desconto máximo que respeita a margem mínima", () => {
    const r = calculatePromo(base); // preço mínimo 20/0.7 = 28.58 -> 42.8%
    expect(r.minPromoPrice).toBe(28.58);
    expect(r.maxDiscountPct).toBe(42.8);
    expect(calculatePromo({ ...base, discountPct: 42.8 }).meetsMinMargin).toBe(true);
  });

  it("limita as vendas ao estoque disponível", () => {
    const r = calculatePromo({ ...base, plannedUnits: 15 });
    expect(r.sellableUnits).toBe(10);
    expect(r.limitedByStock).toBe(true);
    expect(r.revenue).toBe(400);
    expect(r.totalProfit).toBe(200);
  });

  it("rejeita entradas inválidas", () => {
    expect(calculatePromo({ ...base, price: 0 }).errors.length).toBeGreaterThan(0);
    expect(calculatePromo({ ...base, stock: 2.5 }).errors.length).toBeGreaterThan(0);
  });
});

describe("limites financeiros", () => {
  it("não aprova um preço um centavo abaixo da margem real", () => {
    const result = calculatePromo({
      ...base,
      cost: 0.01,
      price: 0.02,
      minMarginPct: 30,
      discountPct: 50,
    });
    expect(result.minPromoPrice).toBe(0.02);
    expect(result.meetsMinMargin).toBe(false);
  });
  it.each([Infinity, -Infinity, NaN])("rejeita preço não finito %s sem propagar NaN", (price) => {
    const result = calculatePromo({ ...base, price });
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.meetsMinMargin).toBe(false);
    expect(Number.isFinite(result.revenue)).toBe(true);
  });
  it("rejeita dinheiro com fração de centavo e totais inseguros", () => {
    expect(calculatePromo({ ...base, cost: 0.001 }).errors.length).toBeGreaterThan(0);
    expect(
      calculatePromo({ ...base, price: Number.MAX_SAFE_INTEGER, stock: 100 }).errors.length,
    ).toBeGreaterThan(0);
  });
  it("não aprova uma venda arredondada para preço zero", () => {
    expect(
      calculatePromo({ ...base, cost: 0, price: 0.01, minMarginPct: 0, discountPct: 99.9 })
        .meetsMinMargin,
    ).toBe(false);
  });
  it("o desconto recomendado preserva a margem em diferentes preços e custos", () => {
    for (const price of [0.1, 0.99, 10, 49.9, 1000])
      for (const cost of [0, 0.01, price / 2])
        for (const minMarginPct of [0, 10, 30, 75]) {
          const input = { ...base, price, cost: Math.round(cost * 100) / 100, minMarginPct };
          const result = calculatePromo(input);
          if (result.minPromoPrice <= price)
            expect(
              calculatePromo({ ...input, discountPct: result.maxDiscountPct }).meetsMinMargin,
            ).toBe(true);
        }
  });
});
