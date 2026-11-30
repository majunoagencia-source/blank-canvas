import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getSupabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Content = { id: string; title: string; tool: string; content: string; created_at: string };
const PAGE_SIZE = 20;

// Remount this component with the account ID as key so drafts never cross accounts.
export function SavedLibrary({ userId }: { userId: string }) {
  const [items, setItems] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Content | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    setItems([]);
    setEditing(null);
    setExpanded(null);
    setSearch("");
    void (async () => {
      try {
        const sb = getSupabase();
        if (!sb) throw new Error("Conta indisponível");
        const { data, error } = await sb
          .from("saved_contents")
          .select("id,title,tool,content,created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .order("id", { ascending: false })
          .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
        if (error) throw error;
        if (active) {
          setItems((data ?? []).slice(0, PAGE_SIZE));
          setHasNext((data?.length ?? 0) > PAGE_SIZE);
        }
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [userId, page, retry]);

  async function mutate(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await action();
    } catch {
      toast.error("Não foi possível salvar a alteração. Tente novamente.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  const filtered = items.filter((item) =>
    `${item.title} ${item.tool} ${item.content}`
      .toLocaleLowerCase("pt-BR")
      .includes(search.toLocaleLowerCase("pt-BR")),
  );
  return (
    <section
      className="mt-8 space-y-4 rounded-2xl border bg-card p-5"
      aria-label="Meus conteúdos salvos"
    >
      <h2 className="font-display text-2xl font-semibold text-primary-deep">
        Meus conteúdos salvos
      </h2>
      <div>
        <Label htmlFor="saved-search">Buscar nesta página</Label>
        <Input
          id="saved-search"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {loading ? (
        <p role="status">Carregando conteúdos...</p>
      ) : error ? (
        <div role="alert">
          <p>Não foi possível carregar seus conteúdos.</p>
          <Button variant="outline" onClick={() => setRetry((value) => value + 1)}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        <>
          {filtered.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {search
                ? "Nenhum conteúdo encontrado nesta página."
                : "Nenhum conteúdo salvo nesta página."}
            </p>
          )}
          {filtered.map((item) => (
            <article key={item.id} className="space-y-2 rounded-xl border p-4">
              <p className="text-xs text-muted-foreground">
                {item.tool} · {new Date(item.created_at).toLocaleDateString("pt-BR")}
              </p>
              <h3 className="break-words text-sm font-medium">{item.title}</h3>
              {editing?.id === item.id ? (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void mutate(async () => {
                      const sb = getSupabase();
                      if (!sb) throw new Error("Conta indisponível");
                      const title = editing.title.trim(),
                        content = editing.content.trim();
                      if (!title || !content) throw new Error("Campos obrigatórios");
                      const { data, error } = await sb
                        .from("saved_contents")
                        .update({ title, content })
                        .eq("id", item.id)
                        .eq("user_id", userId)
                        .select("id");
                      if (error || !data?.length) throw error ?? new Error("Conteúdo indisponível");
                      setItems((old) =>
                        old.map((row) => (row.id === item.id ? { ...row, title, content } : row)),
                      );
                      setEditing(null);
                      toast.success("Conteúdo atualizado!");
                    });
                  }}
                >
                  <Label htmlFor={`title-${item.id}`}>Título</Label>
                  <Input
                    id={`title-${item.id}`}
                    required
                    maxLength={120}
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  />
                  <Label htmlFor={`content-${item.id}`}>Texto</Label>
                  <textarea
                    id={`content-${item.id}`}
                    required
                    maxLength={30000}
                    className="min-h-48 w-full rounded-xl border bg-background p-3 text-sm"
                    value={editing.content}
                    onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                  />
                  <div className="flex gap-2">
                    <Button type="submit" disabled={busy}>
                      Salvar alterações
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => setEditing(null)}
                    >
                      Cancelar
                    </Button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      aria-expanded={expanded === item.id}
                      onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                    >
                      {expanded === item.id ? "Ocultar" : "Visualizar"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => setEditing({ ...item })}
                    >
                      Editar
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
                      disabled={busy}
                      onClick={() => {
                        if (!window.confirm("Excluir este conteúdo salvo?")) return;
                        void mutate(async () => {
                          const sb = getSupabase();
                          if (!sb) throw new Error("Conta indisponível");
                          const { data, error } = await sb
                            .from("saved_contents")
                            .delete()
                            .eq("id", item.id)
                            .eq("user_id", userId)
                            .select("id");
                          if (error || !data?.length)
                            throw error ?? new Error("Conteúdo indisponível");
                          if (items.length === 1 && page > 0) setPage(page - 1);
                          else setRetry((value) => value + 1);
                          toast.success("Conteúdo excluído.");
                        });
                      }}
                    >
                      Excluir
                    </Button>
                  </div>
                  {expanded === item.id && (
                    <p className="whitespace-pre-wrap break-words text-sm">{item.content}</p>
                  )}
                </>
              )}
            </article>
          ))}
        </>
      )}
      <nav
        className="flex items-center justify-between gap-3"
        aria-label="Páginas dos conteúdos salvos"
      >
        <Button
          variant="outline"
          disabled={loading || busy || page === 0}
          onClick={() => setPage((value) => value - 1)}
        >
          Anterior
        </Button>
        <span className="text-sm" aria-live="polite">
          Página {page + 1}
        </span>
        <Button
          variant="outline"
          disabled={loading || busy || error || !hasNext}
          onClick={() => setPage((value) => value + 1)}
        >
          Próxima
        </Button>
      </nav>
    </section>
  );
}
