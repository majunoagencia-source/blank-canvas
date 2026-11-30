import { ProductPicker } from "@/components/criarte/ProductPicker";
import { CopyBox } from "@/components/criarte/CopyBox";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { AppShell, PageTitle } from "@/components/criarte/AppShell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { brl, calculatePromo } from "@/lib/promo";
import { logActivity } from "@/lib/activity";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/promocoes")({
  head: () =>
    pageHead("Criador de promoções", "Calcule descontos respeitando margem mínima e estoque."),
  component: Page,
});

const FIELDS = [
  { key: "cost", label: "Custo por unidade (R$)", step: "0.01" },
  { key: "price", label: "Preço normal (R$)", step: "0.01" },
  { key: "discountPct", label: "Desconto (%)", step: "0.1" },
  { key: "minMarginPct", label: "Margem mínima (%)", step: "0.1" },
  { key: "stock", label: "Estoque (unidades)", step: "1" },
  { key: "plannedUnits", label: "Quero vender (unidades)", step: "1" },
] as const;
type Key = (typeof FIELDS)[number]["key"];

function Page() {
  const [v, setV] = useState<Record<Key, string>>({
    cost: "20",
    price: "50",
    discountPct: "20",
    minMarginPct: "30",
    stock: "10",
    plannedUnits: "10",
  });
  const n = (k: Key) => (v[k].trim() ? Number(v[k].replace(",", ".")) : Number.NaN);
  const r = calculatePromo({
    cost: n("cost"),
    price: n("price"),
    discountPct: n("discountPct"),
    minMarginPct: n("minMarginPct"),
    stock: n("stock"),
    plannedUnits: n("plannedUnits"),
  });
  return (
    <AppShell>
      <PageTitle
        title="Criador de promoções"
        desc="Contas exatas: você vê na hora se o desconto cabe na sua margem."
      />
      <ProductPicker
        onSelect={(product) =>
          setV((current) => ({
            ...current,
            cost: product.cost?.toString() ?? "",
            price: product.price?.toString() ?? "",
            stock: product.stock?.toString() ?? "",
          }))
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="grid content-start gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <div key={f.key}>
              <Label htmlFor={f.key}>{f.label}</Label>
              <Input
                id={f.key}
                type="number"
                min={0}
                step={f.step}
                value={v[f.key]}
                onChange={(e) => setV({ ...v, [f.key]: e.target.value })}
              />
            </div>
          ))}
        </div>
        <div className="space-y-4 rounded-2xl border bg-card p-5" aria-live="polite">
          {r.errors.length > 0 ? (
            <ul className="space-y-1 text-sm text-destructive">
              {r.errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          ) : (
            <>
              <div
                className={`flex items-start gap-2 rounded-xl p-3 text-sm ${r.meetsMinMargin ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}
                data-testid="margin-status"
              >
                {r.meetsMinMargin ? (
                  <CheckCircle2 className="size-5 shrink-0" />
                ) : (
                  <AlertTriangle className="size-5 shrink-0" />
                )}
                {r.meetsMinMargin
                  ? "Promoção dentro da sua margem mínima."
                  : `Abaixo da margem mínima. Desconto máximo seguro: ${r.maxDiscountPct.toLocaleString("pt-BR")}%.`}
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                <Stat label="Preço promocional" value={brl(r.promoPrice)} testId="promo-price" />
                <Stat
                  label="Margem"
                  value={`${r.marginPct.toLocaleString("pt-BR")}%`}
                  testId="margin"
                />
                <Stat label="Lucro por unidade" value={brl(r.unitProfit)} />
                <Stat label="Preço mínimo seguro" value={brl(r.minPromoPrice)} />
                <Stat label="Unidades vendáveis" value={String(r.sellableUnits)} />
                <Stat label="Faturamento" value={brl(r.revenue)} />
                <Stat label="Lucro total" value={brl(r.totalProfit)} />
                <Stat
                  label="Desconto máximo"
                  value={`${r.maxDiscountPct.toLocaleString("pt-BR")}%`}
                />
              </dl>
              {r.limitedByStock && (
                <p className="text-sm text-muted-foreground">
                  Seu estoque limita a promoção a {r.sellableUnits} unidades.
                </p>
              )}
              <CopyBox
                tool="Promoção"
                text={`Promoção: ${v.discountPct}% de desconto\nPreço promocional: ${brl(r.promoPrice)}\nMargem: ${r.marginPct}%\nUnidades: ${r.sellableUnits}\nLucro total: ${brl(r.totalProfit)}`}
              />
              <Button
                variant="outline"
                onClick={() => logActivity("Promoção", `${v.discountPct}% de desconto`)}
              >
                Salvar no histórico
              </Button>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}

function Stat({ label, value, testId }: { label: string; value: string; testId?: string }) {
  return (
    <div className="rounded-xl bg-muted p-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-lg font-semibold" {...(testId ? { "data-testid": testId } : {})}>
        {value}
      </dd>
    </div>
  );
}
