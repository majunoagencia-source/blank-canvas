import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Coins, History } from "lucide-react";
import { AppShell } from "@/components/criarte/AppShell";
import { TOOLS } from "@/lib/tools";
import { readActivity, type Activity } from "@/lib/activity";
import { useAuth } from "@/hooks/use-auth";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/")({
  head: () => pageHead("Início", "Seu painel de vendas: ferramentas para vender mais hoje."),
  component: Dashboard,
});

function greeting(h: number) {
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
}

function Dashboard() {
  const { user, profile, configured } = useAuth();
  const [hello, setHello] = useState("Olá");
  const [activity, setActivity] = useState<Activity[]>([]);
  useEffect(() => {
    setHello(greeting(new Date().getHours()));
    const refresh = () => setActivity(readActivity());
    refresh();
    window.addEventListener("criarte:activity", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("criarte:activity", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [user?.id]);
  const name = profile?.full_name?.split(" ")[0];
  const credits = user && typeof profile?.credits === "number" ? profile.credits : null;

  return (
    <AppShell>
      <section className="rounded-2xl bg-hero p-6 shadow-soft md:p-8">
        <p className="text-sm font-medium text-secondary-foreground">Menos dúvidas. Mais vendas.</p>
        <h1 className="mt-1 font-display text-4xl font-semibold text-primary-deep md:text-5xl">
          {hello}
          {name ? `, ${name}` : ""}!
        </h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          Escolha uma ferramenta e transforme seu trabalho artesanal em vendas hoje.
        </p>
        <Link
          to="/vender-hoje"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 font-medium text-primary-foreground"
        >
          Preciso vender hoje <ArrowRight className="size-4" />
        </Link>
      </section>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Coins className="size-4 text-primary" /> Créditos
          </div>
          {credits !== null ? (
            <p
              className="mt-2 font-display text-4xl font-semibold text-primary-deep"
              data-testid="credits"
            >
              {credits}
            </p>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground" data-testid="credits">
              {!configured
                ? "Disponível quando sua conta estiver conectada."
                : user
                  ? "Seu saldo ainda não foi definido."
                  : "Entre para ver seu saldo."}
            </p>
          )}
        </div>
        <div className="rounded-2xl border bg-card p-5">
          <div className="flex items-center gap-2 text-sm font-medium">
            <History className="size-4 text-primary" /> Atividades neste aparelho
          </div>
          {activity.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Nenhuma atividade ainda. Use uma ferramenta para começar.
            </p>
          ) : (
            <ul className="mt-2 space-y-1 text-sm">
              {activity.slice(0, 4).map((a) => (
                <li key={a.at} className="flex justify-between gap-2">
                  <span className="min-w-0 truncate">
                    {a.tool}: {a.label}
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {new Date(a.at).toLocaleDateString("pt-BR")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {user && (
        <Link
          to="/perfil"
          className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-primary-deep"
        >
          Meus conteúdos salvos <ArrowRight className="size-4" />
        </Link>
      )}
      <h2 className="mt-10 font-display text-2xl font-semibold text-primary-deep">
        Suas ferramentas
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((t) => (
          <Link
            key={t.to}
            to={t.to}
            className="group rounded-2xl border bg-card p-5 transition-shadow hover:shadow-soft"
          >
            <span className="grid size-11 place-items-center rounded-xl bg-secondary text-primary">
              <t.icon className="size-5" />
            </span>
            <h3 className="mt-4 font-semibold">{t.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t.desc}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
              Abrir <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
