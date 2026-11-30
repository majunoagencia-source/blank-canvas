import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { commercialRequest } from "@/lib/commercial-api";
import { isAdmin } from "../../supabase/functions/_shared/domain";
import { AppShell, PageTitle } from "@/components/criarte/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { pageHead } from "@/lib/head";
export const Route = createFileRoute("/administracao")({
  head: () => pageHead("Administração", "Gestão de usuários, planos e créditos."),
  component: Page,
});
type Profile = {
  id: string;
  full_name: string | null;
  business_name: string | null;
  credits: number;
};
type Plan = {
  id: string;
  name: string;
  price_cents: number | null;
  monthly_credits: number | null;
  enabled: boolean;
};
type Summary = {
  profiles: Profile[];
  plans: Plan[];
  usage: { id: string; tool: string; credits: number; created_at: string }[];
  subscriptions: { id: string; user_id: string; plan_id: string; status: string }[];
  aiConfigured: boolean;
};
function Page() {
  const { user, loading } = useAuth();
  return (
    <AppShell>
      <PageTitle title="Administração" desc="Gerencie os dados comerciais com acesso restrito." />
      {loading ? (
        <p role="status">Verificando acesso...</p>
      ) : !user ? (
        <p>
          <Link to="/entrar" className="underline">
            Entre
          </Link>{" "}
          com uma conta administrativa.
        </p>
      ) : !isAdmin(user) ? (
        <p role="alert">Sua conta não tem permissão para acessar esta área.</p>
      ) : (
        <Admin key={user.id} />
      )}
    </AppShell>
  );
}
function Admin() {
  const [data, setData] = useState<Summary | null>(null),
    [error, setError] = useState<string | null>(null),
    [loading, setLoading] = useState(true),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void commercialRequest<Summary>({ action: "admin-summary" })
      .then((value) => {
        if (active) setData(value);
      })
      .catch((error) => {
        if (active)
          setError(
            error instanceof Error ? error.message : "Não foi possível carregar a administração.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);
  if (loading) return <p role="status">Carregando administração...</p>;
  if (error || !data)
    return (
      <div role="alert">
        <p>{error}</p>
        <Button variant="outline" onClick={() => setRetry((value) => value + 1)}>
          Tentar novamente
        </Button>
      </div>
    );
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Contas exibidas" value={data.profiles.length} />
        <Stat label="Gerações recentes exibidas" value={data.usage.length} />
        <Stat label="IA configurada" value={data.aiConfigured ? "Sim" : "Não"} />
      </div>
      <p className="text-xs text-muted-foreground">
        As listas mostram no máximo os 100 registros mais recentes. Cada operação é autorizada
        novamente no servidor.
      </p>
      <section className="space-y-3 rounded-2xl border bg-card p-5">
        <h2 className="font-display text-2xl text-primary-deep">Contas e saldos</h2>
        {data.profiles.length === 0 ? (
          <p>Nenhuma conta registrada.</p>
        ) : (
          <ul className="space-y-2">
            {data.profiles.map((profile) => (
              <li
                key={profile.id}
                className="flex flex-wrap justify-between gap-3 rounded-lg border p-3"
              >
                <div>
                  <p className="font-medium">
                    {profile.business_name || profile.full_name || "Conta sem nome"}
                  </p>
                  <p className="break-all text-xs text-muted-foreground">{profile.id}</p>
                </div>
                <strong>{profile.credits} créditos</strong>
              </li>
            ))}
          </ul>
        )}
        <CreditGrant profiles={data.profiles} onSaved={() => setRetry((value) => value + 1)} />
      </section>
      <section className="space-y-4 rounded-2xl border bg-card p-5">
        <h2 className="font-display text-2xl text-primary-deep">Planos</h2>
        <p className="text-sm text-muted-foreground">
          Configure os valores comerciais. Habilitar um plano o exibe no aplicativo; a contratação
          depende da integração de pagamento.
        </p>
        {data.plans.map((plan) => (
          <PlanEditor key={plan.id} plan={plan} onSaved={() => setRetry((value) => value + 1)} />
        ))}
      </section>
      <section className="space-y-3 rounded-2xl border bg-card p-5">
        <h2 className="font-display text-2xl text-primary-deep">Assinaturas registradas</h2>
        {data.subscriptions.length === 0 ? (
          <p>Nenhuma assinatura registrada.</p>
        ) : (
          data.subscriptions.map((subscription) => (
            <p key={subscription.id} className="break-all text-sm">
              {subscription.user_id} · {subscription.plan_id} · {subscription.status}
            </p>
          ))
        )}
      </section>
    </div>
  );
}
function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}
function CreditGrant({ profiles, onSaved }: { profiles: Profile[]; onSaved: () => void }) {
  const [userId, setUserId] = useState(""),
    [amount, setAmount] = useState(""),
    [reason, setReason] = useState(""),
    [busy, setBusy] = useState(false);
  const pending = useRef(false),
    request = useRef<{ source: string; id: string } | null>(null);
  return (
    <form
      className="grid gap-3 border-t pt-4 sm:grid-cols-2"
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending.current) return;
        pending.current = true;
        setBusy(true);
        try {
          const source = JSON.stringify({ userId, amount, reason });
          if (request.current?.source !== source)
            request.current = { source, id: crypto.randomUUID() };
          await commercialRequest({
            action: "admin-grant",
            userId,
            amount: Number(amount),
            reason,
            requestId: request.current.id,
          });
          request.current = null;
          toast.success("Créditos registrados no extrato.");
          onSaved();
        } catch (error) {
          toast.error(
            error instanceof Error ? error.message : "Não foi possível registrar créditos.",
          );
        } finally {
          pending.current = false;
          setBusy(false);
        }
      }}
    >
      <h3 className="font-semibold sm:col-span-2">Conceder créditos</h3>
      <div>
        <Label htmlFor="credit-user">Conta</Label>
        <select
          id="credit-user"
          required
          className="w-full rounded-lg border bg-background p-2 text-sm"
          value={userId}
          onChange={(event) => setUserId(event.target.value)}
        >
          <option value="">Selecione uma conta</option>
          {profiles.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profile.business_name || profile.full_name || profile.id} · {profile.id.slice(0, 8)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor="credit-amount">Quantidade</Label>
        <Input
          id="credit-amount"
          type="number"
          min={1}
          max={100000}
          step={1}
          required
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor="credit-reason">Motivo para o extrato</Label>
        <Input
          id="credit-reason"
          minLength={3}
          maxLength={200}
          required
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </div>
      <Button type="submit" disabled={busy || !profiles.length}>
        {busy ? "Registrando..." : "Registrar créditos"}
      </Button>
    </form>
  );
}
function PlanEditor({ plan, onSaved }: { plan: Plan; onSaved: () => void }) {
  const [name, setName] = useState(plan.name),
    [price, setPrice] = useState(plan.price_cents === null ? "" : String(plan.price_cents / 100)),
    [credits, setCredits] = useState(plan.monthly_credits?.toString() ?? ""),
    [enabled, setEnabled] = useState(plan.enabled),
    [busy, setBusy] = useState(false);
  const pending = useRef(false);
  return (
    <form
      className="grid gap-3 rounded-xl border p-4 sm:grid-cols-3"
      onSubmit={async (event) => {
        event.preventDefault();
        if (pending.current) return;
        pending.current = true;
        setBusy(true);
        try {
          await commercialRequest({
            action: "admin-plan",
            id: plan.id,
            name,
            price_cents: Math.round(Number(price) * 100),
            monthly_credits: Number(credits),
            enabled,
          });
          toast.success("Plano atualizado.");
          onSaved();
        } catch (error) {
          toast.error(
            error instanceof Error ? error.message : "Não foi possível atualizar o plano.",
          );
        } finally {
          pending.current = false;
          setBusy(false);
        }
      }}
    >
      <div>
        <Label htmlFor={`plan-name-${plan.id}`}>Nome do plano</Label>
        <Input
          id={`plan-name-${plan.id}`}
          required
          maxLength={100}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div>
        <Label htmlFor={`plan-price-${plan.id}`}>Preço mensal (R$)</Label>
        <Input
          id={`plan-price-${plan.id}`}
          type="number"
          required
          min={0}
          step="0.01"
          value={price}
          onChange={(event) => setPrice(event.target.value)}
        />
      </div>
      <div>
        <Label htmlFor={`plan-credits-${plan.id}`}>Créditos mensais</Label>
        <Input
          id={`plan-credits-${plan.id}`}
          required
          type="number"
          min={0}
          step={1}
          value={credits}
          onChange={(event) => setCredits(event.target.value)}
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => setEnabled(event.target.checked)}
        />
        Exibir plano
      </label>
      <Button type="submit" disabled={busy}>
        {busy ? "Salvando..." : "Salvar plano"}
      </Button>
    </form>
  );
}
