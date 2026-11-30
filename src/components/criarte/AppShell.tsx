import { isAdmin } from "../../../supabase/functions/_shared/domain";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Home, UserRound } from "lucide-react";
import { TOOLS } from "@/lib/tools";
import { useAuth } from "@/hooks/use-auth";

const NAV = [{ to: "/" as const, short: "Início", title: "Início", icon: Home }, ...TOOLS];

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="grid size-9 place-items-center rounded-full bg-primary font-display text-xl font-semibold text-primary-foreground">
        C
      </span>
      <span className="leading-tight">
        <span className="block font-display text-xl font-semibold text-primary-deep">
          Criarte Vendas
        </span>
        <span className="block text-[11px] text-muted-foreground">Menos dúvidas. Mais vendas.</span>
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r bg-sidebar p-5 md:flex">
        <Logo />
        <nav className="mt-8 flex flex-col gap-1" aria-label="Menu principal">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground transition-colors hover:bg-sidebar-accent"
              activeProps={{
                className: "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
              }}
            >
              <n.icon className="size-4 shrink-0" />
              {n.title}
            </Link>
          ))}
          {user && isAdmin(user) && (
            <Link
              to="/administracao"
              className="rounded-lg px-3 py-2 text-sm hover:bg-sidebar-accent"
            >
              Administração
            </Link>
          )}
        </nav>
        <Link
          to={user ? "/perfil" : "/entrar"}
          className="mt-auto flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-sidebar-accent"
        >
          <UserRound className="size-4" />
          {user ? "Meu perfil" : "Entrar"}
        </Link>
      </aside>

      <header className="flex items-center justify-between border-b bg-card px-4 py-3 md:hidden">
        <Logo />
        <Link
          to={user ? "/perfil" : "/entrar"}
          aria-label={user ? "Meu perfil" : "Entrar"}
          className="rounded-full p-2 hover:bg-secondary"
        >
          <UserRound className="size-5 text-primary-deep" />
        </Link>
      </header>

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-card focus:p-3"
      >
        Pular para o conteúdo
      </a>
      <main
        id="main-content"
        tabIndex={-1}
        className="px-4 pb-28 pt-6 md:ml-64 md:px-10 md:pb-12 md:pt-10"
      >
        <div className="mx-auto max-w-5xl">
          {user && isAdmin(user) && (
            <Link
              to="/administracao"
              className="mb-4 inline-block text-sm text-primary underline md:hidden"
            >
              Administração
            </Link>
          )}
          {children}
        </div>
      </main>

      <nav
        aria-label="Menu inferior"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {NAV.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            activeOptions={{ exact: true }}
            className="flex flex-col items-center gap-1 px-1 py-2 text-[10px] text-muted-foreground"
            activeProps={{ className: "text-primary font-medium" }}
          >
            <n.icon className="size-5" />
            <span className="truncate">{n.short}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PageTitle({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="mb-6">
      <h1 className="font-display text-3xl font-semibold text-primary-deep md:text-4xl">{title}</h1>
      <p className="mt-1 text-muted-foreground">{desc}</p>
    </div>
  );
}

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center bg-hero px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border bg-card p-8 shadow-soft">
        <Logo />
        <h1 className="mt-6 font-display text-3xl font-semibold text-primary-deep">{title}</h1>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

export function SupabasePending() {
  return (
    <div
      role="status"
      className="rounded-xl border border-dashed border-primary/40 bg-secondary p-4 text-sm text-secondary-foreground"
    >
      A conta ainda não está conectada. O acesso fica disponível assim que o Supabase do projeto for
      configurado.
    </div>
  );
}
