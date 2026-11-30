import { describe, expect, it } from "vitest";
import { calculatePromotion } from "./promotion";
const input = {cost: 10, normal: 25, discount: 20, minimum: 40, target: 100, stock: 8};
describe("calculatePromotion", () => {
  it("calculates price, profit, margin and target", () => {
    expect(calculatePromotion(input)).toEqual({price:20,profit:10,discountValue:5,margin:50,units:5,insufficientStock:false,belowMinimum:false});
  });
  it("warns about insufficient stock and margin", () => {
    expect(calculatePromotion({...input,stock:2,minimum:60})).toMatchObject({insufficientStock:true,belowMinimum:true});
  });
  it("rejects zero price, fractional stock and nonfinite input", () => {
    for (const invalid of [{discount:100},{stock:1.5},{cost:NaN},{normal:0},{target:-1}]) expect(()=>calculatePromotion({...input,...invalid})).toThrow();
  });
  it("rounds currency to cents", () => {
    expect(calculatePromotion({...input,normal:19.99,discount:15}).price).toBe(16.99);
  });
});
