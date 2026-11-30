import { afterEach, describe, expect, it, vi } from "vitest";
import { logActivity, readActivity, setActivityOwner } from "@/lib/activity";
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  setActivityOwner(null);
});
describe("Local activity", () => {
  it("isolates users and guests on a shared device", () => {
    setActivityOwner("alice");
    logActivity("Anúncio", "Produto privado");
    setActivityOwner("bob");
    expect(readActivity()).toEqual([]);
    setActivityOwner(null);
    expect(readActivity()).toEqual([]);
    setActivityOwner("alice");
    expect(readActivity()[0]?.label).toBe("Produto privado");
  });
  it("does not interrupt tools when browser storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceeded");
    });
    expect(() => logActivity("Foto", "foto")).not.toThrow();
  });
  it("discards malformed stored data", () => {
    localStorage.setItem(
      "criarte.activity.v2:guest",
      JSON.stringify([null, { tool: "a", label: "b", at: "invalid" }]),
    );
    expect(readActivity()).toEqual([]);
  });
});
