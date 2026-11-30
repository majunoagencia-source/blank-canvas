import { CommercialAI } from "@/components/criarte/CommercialAI";
import { ProductPicker } from "@/components/criarte/ProductPicker";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageTitle } from "@/components/criarte/AppShell";
import { CopyBox } from "@/components/criarte/CopyBox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { buildMessage, MESSAGE_KINDS, type MessageKind } from "@/lib/templates";
import { logActivity } from "@/lib/activity";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/mensagens")({
  head: () =>
    pageHead("Mensagens inteligentes", "Mensagens prontas para orçamento, cobrança e pós-venda."),
  component: Page,
});

function Page() {
  const [kind, setKind] = useState<MessageKind>("orcamento");
  const [v, setV] = useState({ client: "", product: "", value: "", date: "" });
  const label = MESSAGE_KINDS.find((k) => k.id === kind)?.label ?? "";
  return (
    <AppShell>
      <PageTitle
        title="Mensagens inteligentes"
        desc="Escolha a situação, ajuste os dados e copie a mensagem."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {MESSAGE_KINDS.map((k) => (
          <Button
            key={k.id}
            variant={k.id === kind ? "default" : "outline"}
            size="sm"
            onClick={() => setKind(k.id)}
          >
            {k.label}
          </Button>
        ))}
      </div>
      <ProductPicker
        onSelect={(product) =>
          setV((current) => ({
            ...current,
            product: product.name,
            value:
              product.price === null
                ? ""
                : product.price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
          }))
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="grid content-start gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-2">
          <div>
            <Label htmlFor="m1">Nome da cliente</Label>
            <Input
              id="m1"
              value={v.client}
              onChange={(e) => setV({ ...v, client: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="m2">Produto</Label>
            <Input
              id="m2"
              value={v.product}
              onChange={(e) => setV({ ...v, product: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="m3">Valor</Label>
            <Input
              id="m3"
              value={v.value}
              onChange={(e) => setV({ ...v, value: e.target.value })}
              placeholder="R$ 120,00"
            />
          </div>
          <div>
            <Label htmlFor="m4">Data</Label>
            <Input
              id="m4"
              value={v.date}
              onChange={(e) => setV({ ...v, date: e.target.value })}
              placeholder="sexta-feira"
            />
          </div>
        </div>
        <CopyBox
          tool="Mensagem"
          text={buildMessage(kind, v)}
          onCopy={() => logActivity("Mensagem", label)}
        />
      </div>
      <CommercialAI tool="mensagem" input={{ ...v, kind }} />
    </AppShell>
  );
}
