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
    const r = calculatePromo(base); // preço mínimo 20/0.7 = 28.57 -> 42.8%
    expect(r.minPromoPrice).toBe(28.57);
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
