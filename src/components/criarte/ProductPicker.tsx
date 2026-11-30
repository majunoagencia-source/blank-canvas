import { useEffect, useId, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { listProducts, type Product } from "@/lib/products";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
export function ProductPicker({ onSelect }: { onSelect: (product: Product) => void }) {
  const { user } = useAuth();
  return user ? <Picker key={user.id} userId={user.id} onSelect={onSelect} /> : null;
}
function Picker({ userId, onSelect }: { userId: string; onSelect: (product: Product) => void }) {
  const id = useId();
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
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
    <div className="mb-5 space-y-2 rounded-xl border bg-card p-4">
      <Label htmlFor={id}>Preencher com um produto cadastrado</Label>
      <select
        id={id}
        className="w-full rounded-lg border bg-background p-2 text-sm"
        disabled={loading || error}
        value=""
        onChange={(e) => {
          const item = items.find((row) => row.id === e.target.value);
          if (item) onSelect(item);
        }}
      >
        <option value="">{loading ? "Carregando produtos..." : "Selecione um produto"}</option>
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      {error ? (
        <div role="alert">
          <p className="text-sm">Não foi possível carregar os produtos.</p>
          <Button size="sm" variant="outline" onClick={() => setRetry((value) => value + 1)}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        !loading &&
        items.length === 0 && (
          <p className="text-xs text-muted-foreground">
            Cadastre produtos no seu perfil ou preencha os campos manualmente.
          </p>
        )
      )}
    </div>
  );
}
