import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getSupabase } from "@/lib/supabase";
import {
  EMPTY_PRODUCT,
  listProducts,
  parseProduct,
  type Product,
  type ProductDraft,
} from "@/lib/products";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
export function ProductCatalog({ userId }: { userId: string }) {
  const [items, setItems] = useState<Product[]>([]);
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_PRODUCT);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const pending = useRef(false);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    void listProducts(userId)
      .then((data) => {
        if (active) setItems(data);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, retry]);
  return (
    <section className="mt-8 space-y-4 rounded-2xl border bg-card p-5" aria-label="Meus produtos">
      <h2 className="font-display text-2xl font-semibold text-primary-deep">Meus produtos</h2>
      <p className="text-sm text-muted-foreground">
        Use seus produtos para preencher anúncios, mensagens, planos de vendas e promoções. Exibimos
        até 200 produtos.
      </p>
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (pending.current) return;
          pending.current = true;
          setBusy(true);
          try {
            let values;
            try {
              values = parseProduct(draft);
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Revise os campos.");
              return;
            }
            const sb = getSupabase();
            if (!sb) throw new Error("Conta indisponível");
            const result = editing
              ? await sb
                  .from("products")
                  .update(values)
                  .eq("id", editing)
                  .eq("user_id", userId)
                  .select("id")
              : await sb
                  .from("products")
                  .insert({ user_id: userId, ...values })
                  .select("id");
            if (result.error || !result.data?.length)
              throw result.error ?? new Error("Produto indisponível");
            setDraft(EMPTY_PRODUCT);
            setEditing(null);
            setRetry((value) => value + 1);
            toast.success("Produto salvo!");
          } catch {
            toast.error("Não foi possível salvar o produto. Tente novamente.");
          } finally {
            pending.current = false;
            setBusy(false);
          }
        }}
      >
        <div className="sm:col-span-2">
          <Label htmlFor="product-name">Nome do produto</Label>
          <Input
            id="product-name"
            required
            maxLength={120}
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="product-description">Descrição ou diferencial</Label>
          <Input
            id="product-description"
            maxLength={2000}
            value={draft.description}
            onChange={(e) => setDraft({ ...draft, description: e.target.value })}
          />
        </div>
        {(
          [
            { key: "cost", label: "Custo (R$)", step: "0.01" },
            { key: "price", label: "Preço (R$)", step: "0.01" },
            { key: "stock", label: "Estoque", step: "1" },
          ] as const
        ).map((field) => (
          <div key={field.key}>
            <Label htmlFor={`product-${field.key}`}>{field.label}</Label>
            <Input
              id={`product-${field.key}`}
              type="number"
              min={0}
              step={field.step}
              value={draft[field.key]}
              onChange={(e) => setDraft({ ...draft, [field.key]: e.target.value })}
            />
          </div>
        ))}
        <div className="flex items-end gap-2">
          <Button type="submit" disabled={busy}>
            {busy ? "Salvando..." : editing ? "Atualizar produto" : "Cadastrar produto"}
          </Button>
          {editing && (
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => {
                setEditing(null);
                setDraft(EMPTY_PRODUCT);
              }}
            >
              Cancelar
            </Button>
          )}
        </div>
      </form>
      {loading ? (
        <p role="status">Carregando produtos...</p>
      ) : error ? (
        <div role="alert">
          <p>Não foi possível carregar os produtos.</p>
          <Button variant="outline" onClick={() => setRetry((value) => value + 1)}>
            Tentar novamente
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum produto cadastrado.</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
            >
              <div>
                <p className="break-words font-medium">{item.name}</p>
                <p className="text-sm text-muted-foreground">
                  {item.price === null
                    ? "Preço não informado"
                    : item.price.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}{" "}
                  · {item.stock === null ? "Estoque não informado" : `${item.stock} em estoque`}
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setEditing(item.id);
                  setDraft({
                    name: item.name,
                    description: item.description ?? "",
                    cost: item.cost?.toString() ?? "",
                    price: item.price?.toString() ?? "",
                    stock: item.stock?.toString() ?? "",
                  });
                }}
              >
                Editar {item.name}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
