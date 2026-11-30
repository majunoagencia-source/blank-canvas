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
  const [f, setF] = useState({ product: "", stock: "0", price: "0", hasPhotos: false, hasClients: false });
  const [plan, setPlan] = useState<string[]>([]);
  return (
    <AppShell>
      <PageTitle title="Preciso vender hoje" desc="Responda rápido e receba um passo a passo para hoje." />
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          className="space-y-4 rounded-2xl border bg-card p-5"
          onSubmit={(e) => {
            e.preventDefault();
            setPlan(buildSellTodayPlan({ ...f, stock: Number(f.stock) || 0, price: Number(f.price) || 0 }));
            logActivity("Vender hoje", f.product || "plano do dia");
          }}
        >
          <div><Label htmlFor="p">Produto</Label><Input id="p" value={f.product} onChange={(e) => setF({ ...f, product: e.target.value })} placeholder="Ex.: caixa de brigadeiros" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="s">Estoque</Label><Input id="s" type="number" min={0} value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} /></div>
            <div><Label htmlFor="pr">Preço (R$)</Label><Input id="pr" type="number" min={0} step="0.01" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></div>
          </div>
          <div className="flex items-center justify-between"><Label htmlFor="ph">Já tenho fotos boas</Label><Switch id="ph" checked={f.hasPhotos} onCheckedChange={(v) => setF({ ...f, hasPhotos: v })} /></div>
          <div className="flex items-center justify-between"><Label htmlFor="cl">Tenho lista de clientes</Label><Switch id="cl" checked={f.hasClients} onCheckedChange={(v) => setF({ ...f, hasClients: v })} /></div>
          <Button type="submit" className="w-full">Montar meu plano</Button>
        </form>
        {plan.length > 0 && (
          <ol className="space-y-3 rounded-2xl border bg-card p-5" aria-label="Plano do dia">
            {plan.map((s, i) => (
              <li key={s} className="flex gap-3 text-sm"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-xs text-primary-foreground">{i + 1}</span>{s}</li>
            ))}
          </ol>
        )}
      </div>
    </AppShell>
  );
}
