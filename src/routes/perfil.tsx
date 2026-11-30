import { useAuthForm } from "@/components/criarte/useAuthForm";
import { AccountOverview } from "@/components/criarte/AccountOverview";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell, PageTitle, SupabasePending } from "@/components/criarte/AppShell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { getSupabase } from "@/lib/supabase";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/perfil")({
  head: () => pageHead("Meu perfil", "Seu perfil e dados do negócio."),
  component: Page,
});

type SavedContent = {
  id: string;
  title: string;
  tool: string;
  content: string;
  created_at: string;
};

function Page() {
  const { configured, user, profile, profileError, refreshProfile, signOut } = useAuth();
  const { busy, msg, submit } = useAuthForm();
  const userId = user?.id;
  const [saved, setSaved] = useState<SavedContent[]>([]);
  const [savedError, setSavedError] = useState(false);
  const [savedLoading, setSavedLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    setSaved([]);
    setExpanded(null);
    setSavedError(false);
    setSavedLoading(Boolean(userId));
    const sb = getSupabase();
    if (sb && userId) {
      void (async () => {
        try {
          const { data, error } = await sb
            .from("saved_contents")
            .select("id,title,tool,content,created_at")
            .eq("user_id", userId)
            .order("created_at", { ascending: false })
            .limit(100);
          if (error) throw error;
          if (active) setSaved((data ?? []) as SavedContent[]);
        } catch {
          if (active) setSavedError(true);
        } finally {
          if (active) setSavedLoading(false);
        }
      })();
    }
    return () => {
      active = false;
    };
  }, [userId]);
  const [f, setF] = useState({ full_name: "", business_name: "", segment: "", city: "" });
  useEffect(() => {
    if (!profile) {
      setF({ full_name: "", business_name: "", segment: "", city: "" });
      return;
    }
    if (profile)
      setF({
        full_name: profile.full_name ?? "",
        business_name: profile.business_name ?? "",
        segment: profile.segment ?? "",
        city: profile.city ?? "",
      });
  }, [profile]);
  return (
    <AppShell>
      <PageTitle
        title={profile?.onboarded ? "Meu perfil" : "Conte sobre seu negócio"}
        desc="Esses dados personalizam suas ferramentas."
      />
      {!configured ? (
        <SupabasePending />
      ) : !user ? (
        <p>
          Você precisa{" "}
          <Link to="/entrar" className="text-primary underline">
            entrar
          </Link>{" "}
          para ver seu perfil.
        </p>
      ) : (
        <form
          className="grid max-w-xl gap-4 rounded-2xl border bg-card p-5"
          onSubmit={async (e) => {
            e.preventDefault();
            await submit(async () => {
              const { error } = await getSupabase()!
                .from("profiles")
                .upsert({ id: user.id, ...f, onboarded: true });
              if (error) toast.error("Não foi possível salvar o perfil.");
              else {
                toast.success("Perfil salvo!");
                await refreshProfile();
              }
            });
          }}
        >
          {msg && (
            <p role="alert" className="text-sm text-destructive">
              {msg.text}
            </p>
          )}
          {profileError && <p className="text-sm text-destructive">{profileError}</p>}
          <div>
            <Label htmlFor="n">Seu nome</Label>
            <Input
              id="n"
              value={f.full_name}
              onChange={(e) => setF({ ...f, full_name: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="b">Nome do negócio</Label>
            <Input
              id="b"
              value={f.business_name}
              onChange={(e) => setF({ ...f, business_name: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="s">Segmento</Label>
            <Input
              id="s"
              placeholder="Artesanato, confeitaria, papelaria…"
              value={f.segment}
              onChange={(e) => setF({ ...f, segment: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="c">Cidade</Label>
            <Input id="c" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? "Salvando..." : "Salvar"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                void signOut().catch(() => toast.error("Não foi possível sair. Tente novamente."));
              }}
            >
              Sair
            </Button>
          </div>
        </form>
      )}
      <AccountOverview />
      {user && (
        <section className="mt-8 space-y-4 rounded-2xl border bg-card p-5">
          <h2 className="font-display text-2xl font-semibold text-primary-deep">
            Meus conteúdos salvos
          </h2>
          {savedLoading ? (
            <p className="text-sm text-muted-foreground">Carregando conteúdos...</p>
          ) : savedError ? (
            <p role="alert" className="text-sm text-destructive">
              Não foi possível carregar seus conteúdos. Atualize a página para tentar novamente.
            </p>
          ) : saved.length === 0 ? (
            <p className="text-sm text-muted-foreground">Você ainda não salvou nenhum texto.</p>
          ) : (
            saved.map((item) => (
              <article key={item.id} className="space-y-2 rounded-xl border p-4">
                <p className="text-xs text-muted-foreground">
                  {item.tool} · {new Date(item.created_at).toLocaleDateString("pt-BR")}
                </p>
                <p className="break-words text-sm font-medium">{item.title}</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                  >
                    {expanded === item.id ? "Ocultar" : "Visualizar"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(item.content);
                        toast.success("Texto copiado!");
                      } catch {
                        toast.error("Não foi possível copiar.");
                      }
                    }}
                  >
                    Copiar
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      if (!window.confirm("Excluir este conteúdo salvo?")) return;
                      const sb = getSupabase();
                      if (!sb) return;
                      try {
                        const { error } = await sb
                          .from("saved_contents")
                          .delete()
                          .eq("id", item.id)
                          .eq("user_id", user.id);
                        if (error) throw error;
                        setSaved((old) => old.filter((s) => s.id !== item.id));
                        toast.success("Conteúdo excluído.");
                      } catch {
                        toast.error("Não foi possível excluir.");
                      }
                    }}
                  >
                    Excluir
                  </Button>
                </div>
                {expanded === item.id && (
                  <p className="whitespace-pre-wrap break-words text-sm">{item.content}</p>
                )}
              </article>
            ))
          )}
        </section>
      )}
    </AppShell>
  );
}
