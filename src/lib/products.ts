import { getSupabase } from "@/lib/supabase";
export type Product = {
  id: string;
  name: string;
  description: string | null;
  cost: number | null;
  price: number | null;
  stock: number | null;
};
export type ProductDraft = {
  name: string;
  description: string;
  cost: string;
  price: string;
  stock: string;
};
export const EMPTY_PRODUCT: ProductDraft = {
  name: "",
  description: "",
  cost: "",
  price: "",
  stock: "",
};
export function parseProduct(draft: ProductDraft) {
  const money = (value: string) => {
    if (!value.trim()) return null;
    const result = Number(value.replace(",", "."));
    if (
      !Number.isFinite(result) ||
      result < 0 ||
      result > 9999999999.99 ||
      Math.abs(result * 100 - Math.round(result * 100)) > 0.00001
    )
      throw new Error("Informe valores positivos com até duas casas decimais.");
    return result;
  };
  const stock = draft.stock.trim() ? Number(draft.stock) : null;
  if (stock !== null && (!Number.isInteger(stock) || stock < 0 || stock > 2147483647))
    throw new Error("O estoque deve ser um número inteiro positivo ou zero.");
  const name = draft.name.trim();
  if (!name || name.length > 120 || draft.description.length > 2000)
    throw new Error("Informe o nome do produto com até 120 caracteres e descrição com até 2000.");
  return {
    name,
    description: draft.description.trim() || null,
    cost: money(draft.cost),
    price: money(draft.price),
    stock,
  };
}
export async function listProducts(userId: string) {
  const sb = getSupabase();
  if (!sb) throw new Error("Conta indisponível");
  const { data, error } = await sb
    .from("products")
    .select("id,name,description,cost,price,stock")
    .eq("user_id", userId)
    .order("name")
    .order("id")
    .limit(200);
  if (error) throw error;
  return (data ?? []) as Product[];
}
