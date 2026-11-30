import { CommercialAI } from "@/components/criarte/CommercialAI";
import { ProductPicker } from "@/components/criarte/ProductPicker";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell, PageTitle } from "@/components/criarte/AppShell";
import { CopyBox } from "@/components/criarte/CopyBox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { buildAd, type AdInput } from "@/lib/templates";
import { logActivity } from "@/lib/activity";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/anuncios")({
  head: () =>
    pageHead("Criador de anúncios", "Monte anúncios para Instagram, WhatsApp e marketplaces."),
  component: Page,
});

function Page() {
  const [f, setF] = useState<AdInput>({
    product: "",
    benefit: "",
    price: "",
    channel: "instagram",
    cta: "",
  });
  return (
    <AppShell>
      <PageTitle
        title="Criador de anúncios"
        desc="Preencha os campos e o anúncio é montado na hora a partir de modelos."
      />
      <ProductPicker
        onSelect={(product) =>
          setF((current) => ({
            ...current,
            product: product.name,
            benefit: product.description ?? "",
            price:
              product.price === null
                ? ""
                : product.price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
          }))
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-2xl border bg-card p-5">
          <Tabs
            value={f.channel}
            onValueChange={(v) => setF({ ...f, channel: v as AdInput["channel"] })}
          >
            <TabsList className="h-auto w-full flex-wrap">
              <TabsTrigger value="instagram">Instagram</TabsTrigger>
              <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
              <TabsTrigger value="marketplace">Marketplace</TabsTrigger>
            </TabsList>
          </Tabs>
          <div>
            <Label htmlFor="a1">Produto</Label>
            <Input
              id="a1"
              value={f.product}
              onChange={(e) => setF({ ...f, product: e.target.value })}
              placeholder="Ex.: topo de bolo personalizado"
            />
          </div>
          <div>
            <Label htmlFor="a2">Diferencial</Label>
            <Input
              id="a2"
              value={f.benefit}
              onChange={(e) => setF({ ...f, benefit: e.target.value })}
              placeholder="Ex.: personalizado com o nome e tema da festa"
            />
          </div>
          <div>
            <Label htmlFor="a3">Preço</Label>
            <Input
              id="a3"
              value={f.price}
              onChange={(e) => setF({ ...f, price: e.target.value })}
              placeholder="Ex.: R$ 35,00"
            />
          </div>
          <div>
            <Label htmlFor="a4">Chamada para ação</Label>
            <Input
              id="a4"
              value={f.cta}
              onChange={(e) => setF({ ...f, cta: e.target.value })}
              placeholder="Ex.: Garanta o seu pelo WhatsApp"
            />
          </div>
        </div>
        <CopyBox
          tool="Anúncio"
          text={buildAd(f)}
          onCopy={() => logActivity("Anúncio", f.product || "anúncio")}
        />
      </div>
      <CommercialAI tool="anuncio" input={f} />
    </AppShell>
  );
}
