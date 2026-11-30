import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { downloadImageProject, listImageProjects, type ImageProject } from "@/lib/images";
import { Button } from "@/components/ui/button";
export function ImageGallery({
  userId,
  refresh,
  onOpen,
}: {
  userId: string;
  refresh: number;
  onOpen: (blob: Blob, name: string) => void;
}) {
  const [items, setItems] = useState<ImageProject[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(false),
    [page, setPage] = useState(0),
    [hasNext, setHasNext] = useState(false),
    [retry, setRetry] = useState(0),
    [opening, setOpening] = useState(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  useEffect(() => {
    let current = true;
    setLoading(true);
    setError(false);
    void listImageProjects(userId, page)
      .then((result) => {
        if (current) {
          setItems(result.items);
          setHasNext(result.hasNext);
        }
      })
      .catch(() => {
        if (current) setError(true);
      })
      .finally(() => {
        if (current) setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [userId, page, refresh, retry]);
  return (
    <section
      className="mt-8 space-y-4 rounded-2xl border bg-card p-5"
      aria-label="Fotos salvas na conta"
    >
      <h2 className="font-display text-2xl font-semibold text-primary-deep">
        Fotos salvas na conta
      </h2>
      <p className="text-sm text-muted-foreground">
        Somente sua conta acessa as fotos. As prévias expiram após cinco minutos; atualize a lista
        se necessário.
      </p>
      <Button
        size="sm"
        variant="outline"
        disabled={loading}
        onClick={() => setRetry((value) => value + 1)}
      >
        Atualizar fotos
      </Button>
      {loading ? (
        <p role="status">Carregando fotos...</p>
      ) : error ? (
        <p role="alert">Não foi possível carregar as fotos. Tente atualizar a lista.</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhuma foto salva nesta página.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const name = typeof item.settings["name"] === "string" ? item.settings["name"] : "Foto";
            return (
              <article key={item.id} className="space-y-3 rounded-xl border p-3">
                {item.signedUrl ? (
                  <img
                    src={item.signedUrl}
                    alt={name}
                    loading="lazy"
                    className="aspect-square w-full rounded-lg object-contain bg-muted"
                  />
                ) : (
                  <p>Prévia indisponível</p>
                )}
                <p className="break-words text-sm font-medium">{name}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(item.created_at).toLocaleDateString("pt-BR")}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={opening}
                  onClick={async () => {
                    if (opening) return;
                    setOpening(true);
                    try {
                      const blob = await downloadImageProject(userId, item.object_path);
                      if (active.current) onOpen(blob, name);
                    } catch {
                      if (active.current)
                        toast.error("Não foi possível abrir a foto. Tente novamente.");
                    } finally {
                      if (active.current) setOpening(false);
                    }
                  }}
                >
                  Abrir imagem editada
                </Button>
              </article>
            );
          })}
        </div>
      )}
      <nav className="flex items-center justify-between gap-3" aria-label="Páginas das fotos">
        <Button
          variant="outline"
          disabled={loading || page === 0}
          onClick={() => setPage((value) => value - 1)}
        >
          Anterior
        </Button>
        <span className="text-sm">Página {page + 1}</span>
        <Button
          variant="outline"
          disabled={loading || error || !hasNext}
          onClick={() => setPage((value) => value + 1)}
        >
          Próxima
        </Button>
      </nav>
    </section>
  );
}
