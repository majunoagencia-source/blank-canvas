import { CommercialAI } from "@/components/criarte/CommercialAI";
import { ProductPicker } from "@/components/criarte/ProductPicker";
import { CopyBox } from "@/components/criarte/CopyBox";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageTitle } from "@/components/criarte/AppShell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { buildSellTodayPlan } from "@/lib/templates";
import { logActivity } from "@/lib/activity";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/vender-hoje")({
  head: () => pageHead("Preciso vender hoje", "Plano de ação rápido para vender ainda hoje."),
  component: Page,
});

function Page() {
  const [f, setF] = useState({
    product: "",
    stock: "0",
    price: "0",
    hasPhotos: false,
    hasClients: false,
  });
  const [plan, setPlan] = useState<string[]>([]);
  const [done, setDone] = useState<number[]>([]);
  return (
    <AppShell>
      <PageTitle
        title="Preciso vender hoje"
        desc="Responda rápido e receba um passo a passo para hoje."
      />
      <ProductPicker
        onSelect={(product) => {
          setF((current) => ({
            ...current,
            product: product.name,
            price: product.price?.toString() ?? "",
            stock: product.stock?.toString() ?? "",
          }));
          setPlan([]);
          setDone([]);
        }}
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <form
          className="space-y-4 rounded-2xl border bg-card p-5"
          onSubmit={(e) => {
            e.preventDefault();
            setDone([]);
            setPlan(
              buildSellTodayPlan({
                ...f,
                stock: Number(f.stock) || 0,
                price: Number(f.price) || 0,
              }),
            );
            logActivity("Vender hoje", f.product || "plano do dia");
          }}
        >
          <div>
            <Label htmlFor="p">Produto</Label>
            <Input
              id="p"
              required
              maxLength={120}
              value={f.product}
              onChange={(e) => setF({ ...f, product: e.target.value })}
              placeholder="Ex.: caixa de brigadeiros"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="s">Estoque</Label>
              <Input
                id="s"
                required
                step="1"
                type="number"
                min={0}
                value={f.stock}
                onChange={(e) => setF({ ...f, stock: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="pr">Preço (R$)</Label>
              <Input
                id="pr"
                required
                type="number"
                min={0}
                step="0.01"
                value={f.price}
                onChange={(e) => setF({ ...f, price: e.target.value })}
              />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="ph">Já tenho fotos boas</Label>
            <Switch
              id="ph"
              checked={f.hasPhotos}
              onCheckedChange={(v) => setF({ ...f, hasPhotos: v })}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="cl">Tenho lista de clientes</Label>
            <Switch
              id="cl"
              checked={f.hasClients}
              onCheckedChange={(v) => setF({ ...f, hasClients: v })}
            />
          </div>
          <Button type="submit" className="w-full">
            Montar meu plano
          </Button>
        </form>
        {plan.length > 0 && (
          <section className="space-y-4 rounded-2xl border bg-card p-5" aria-label="Plano do dia">
            <h2 className="font-semibold text-primary-deep">Seu checklist de vendas</h2>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {done.length} de {plan.length} tarefas concluídas
            </p>
            <progress
              className="h-2 w-full accent-primary"
              max={plan.length}
              value={done.length}
              aria-label="Progresso das tarefas"
            />
            <ol className="space-y-3">
              {plan.map((s, i) => (
                <li key={i}>
                  <label className="flex cursor-pointer items-start gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="mt-1 size-4 shrink-0 accent-primary"
                      checked={done.includes(i)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setDone((previous) =>
                          checked ? [...previous, i] : previous.filter((n) => n !== i),
                        );
                      }}
                    />
                    <span className={done.includes(i) ? "text-muted-foreground line-through" : ""}>
                      {s}
                    </span>
                  </label>
                </li>
              ))}
            </ol>
            <CopyBox
              tool="Vender hoje"
              text={plan.map((step, index) => `${index + 1}. ${step}`).join("\n")}
            />
            <Button variant="outline" onClick={() => setDone([])} disabled={!done.length}>
              Reiniciar checklist
            </Button>
          </section>
        )}
      </div>
      <CommercialAI
        tool="vender-hoje"
        input={{ ...f, price: Number(f.price), stock: Number(f.stock) }}
      />
    </AppShell>
  );
}
