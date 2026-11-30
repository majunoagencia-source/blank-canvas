import { describe, expect, it } from "vitest";
import { EMPTY_PRODUCT, parseProduct } from "@/lib/products";
describe("Product values", () => {
  it("preserves unknown amounts instead of inventing zero price and stock", () => {
    expect(parseProduct({ ...EMPTY_PRODUCT, name: " Caixa " })).toEqual({
      name: "Caixa",
      description: null,
      cost: null,
      price: null,
      stock: null,
    });
  });
  it("accepts Brazilian decimals and explicit zero stock", () => {
    expect(
      parseProduct({ ...EMPTY_PRODUCT, name: "Caixa", cost: "1,25", price: "10.50", stock: "0" }),
    ).toMatchObject({ cost: 1.25, price: 10.5, stock: 0 });
  });
  it.each([
    { price: "NaN" },
    { cost: "-1" },
    { price: "Infinity" },
    { stock: "1.5" },
    { stock: "2147483648" },
    { price: "1.001" },
    { name: " " },
  ])("rejects invalid product input %o", (fields) => {
    expect(() => parseProduct({ ...EMPTY_PRODUCT, name: "Caixa", ...fields })).toThrow();
  });
});
