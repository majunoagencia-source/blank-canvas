import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";

type Plan = {
  id: string;
  name: string;
  price_cents: number | null;
  monthly_credits: number | null;
};
type Subscription = { id: string; plan_id: string | null; status: string; created_at: string };
type Transaction = { id: string; amount: number; reason: string; created_at: string };
type Generation = {
  id: string;
  tool: string;
  output: unknown;
  created_at: string;
  status: string;
  credit_cost: number;
};
type AccountData = {
  plans: Plan[];
  subscriptions: Subscription[];
  transactions: Transaction[];
  generations: Generation[];
};
const EMPTY: AccountData = { plans: [], subscriptions: [], transactions: [], generations: [] };
const STATUS: Record<string, string> = {
  active: "Ativa",
  inactive: "Inativa",
  canceled: "Cancelada",
  past_due: "Pagamento pendente",
  trialing: "Em teste",
};

export function AccountOverview() {
  const { user, profile } = useAuth();
  const userId = user?.id;
  const [state, setState] = useState<{ owner: string; data: AccountData } | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setState(null);
    setError(false);
    setLoading(true);
    const sb = getSupabase();
    if (!sb || !userId) {
      setLoading(false);
      return;
    }
    const owner = userId;
    void (async () => {
      try {
        const [plans, subscriptions, transactions, generations] = await Promise.all([
          sb
            .from("plans")
            .select("id,name,price_cents,monthly_credits")
            .eq("enabled", true)
            .order("price_cents"),
          sb
            .from("subscriptions")
            .select("id,plan_id,status,created_at")
            .eq("user_id", owner)
            .order("created_at", { ascending: false })
            .limit(10),
          sb
            .from("credit_transactions")
            .select("id,amount,reason,created_at")
            .eq("user_id", owner)
            .order("created_at", { ascending: false })
            .limit(50),
          sb
            .from("generations")
            .select("id,tool,output,created_at,status,credit_cost")
            .eq("user_id", owner)
            .order("created_at", { ascending: false })
            .limit(50),
        ]);
        if ([plans, subscriptions, transactions, generations].some((result) => result.error))
          throw new Error("Falha ao consultar conta");
        if (active)
          setState({
            owner,
            data: {
              plans: plans.data ?? [],
              subscriptions: subscriptions.data ?? [],
              transactions: transactions.data ?? [],
              generations: generations.data ?? [],
            },
          });
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId, retry]);
  if (!user) return null;
  const data = state?.owner === user.id ? state.data : EMPTY;
  return (
    <section
      className="mt-8 space-y-5 rounded-2xl border bg-card p-5"
      aria-label="Plano, créditos e histórico"
    >
      <h2 className="font-display text-2xl font-semibold text-primary-deep">Plano e créditos</h2>
      <p>
        Saldo disponível: <strong>{profile?.credits ?? "Indisponível"}</strong>
      </p>
      {loading ? (
        <p role="status">Carregando sua conta...</p>
      ) : error ? (
        <div role="alert">
          <p>Não foi possível carregar os dados da conta.</p>
          <Button variant="outline" onClick={() => setRetry((value) => value + 1)}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        <>
          <h3 className="font-semibold">Assinaturas</h3>
          {data.subscriptions.length ? (
            data.subscriptions.map((item) => (
              <p key={item.id}>
                {data.plans.find((plan) => plan.id === item.plan_id)?.name ??
                  item.plan_id ??
                  "Plano"}{" "}
                · {STATUS[item.status] ?? "Status em análise"}
              </p>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma assinatura registrada.</p>
          )}
          <h3 className="font-semibold">Planos disponíveis</h3>
          {data.plans.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {data.plans.map((plan) => (
                <article key={plan.id} className="rounded-xl border p-4">
                  <h4 className="font-semibold">{plan.name}</h4>
                  <p>
                    {plan.price_cents === null
                      ? "Preço não configurado"
                      : (plan.price_cents / 100).toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })}
                  </p>
                  <p className="text-sm">{plan.monthly_credits ?? 0} créditos mensais</p>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Os planos ainda não foram disponibilizados.
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            A contratação será disponibilizada após a configuração do pagamento seguro.
          </p>
          <h3 className="font-semibold">Últimas 50 movimentações de créditos</h3>
          {data.transactions.length ? (
            <ul className="space-y-2">
              {data.transactions.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap justify-between gap-2 rounded-xl bg-muted p-3 text-sm"
                >
                  <span>
                    {item.reason} · {new Date(item.created_at).toLocaleDateString("pt-BR")}
                  </span>
                  <strong>
                    {item.amount > 0 ? "+" : ""}
                    {item.amount}
                  </strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Nenhuma movimentação registrada.</p>
          )}
          <h3 className="font-semibold">Últimas 50 gerações na conta</h3>
          {data.generations.length ? (
            data.generations.map((item) => (
              <details key={item.id} className="rounded-xl border p-3">
                <summary className="cursor-pointer text-sm">
                  {item.tool} · {new Date(item.created_at).toLocaleString("pt-BR")} ·{" "}
                  {item.status === "pending"
                    ? "Em processamento"
                    : item.status === "failed"
                      ? "Falhou · créditos devolvidos"
                      : "Concluída"}
                </summary>
                <pre className="mt-3 whitespace-pre-wrap break-words text-sm">
                  {typeof item.output === "string"
                    ? item.output
                    : item.output && typeof item.output === "object" && "text" in item.output
                      ? String(item.output.text)
                      : item.output
                        ? JSON.stringify(item.output, null, 2)
                        : "Nenhum texto gerado."}
                </pre>
              </details>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              Nenhuma geração registrada. Modelos locais não consomem créditos.
            </p>
          )}
        </>
      )}
    </section>
  );
}
