import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getSupabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
type Business = { audience: string; communication_style: string; description: string };
const EMPTY: Business = { audience: "", communication_style: "", description: "" };
export function BusinessProfile({ userId }: { userId: string }) {
  const [draft, setDraft] = useState<Business>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    void (async () => {
      try {
        const sb = getSupabase();
        if (!sb) throw new Error("Conta indisponível");
        const { data, error } = await sb
          .from("business_profiles")
          .select("audience,communication_style,description")
          .eq("user_id", userId)
          .maybeSingle();
        if (error) throw error;
        if (active)
          setDraft(
            data
              ? {
                  audience: data.audience ?? "",
                  communication_style: data.communication_style ?? "",
                  description: data.description ?? "",
                }
              : EMPTY,
          );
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
  return (
    <section
      className="mt-8 space-y-4 rounded-2xl border bg-card p-5"
      aria-label="Perfil comercial"
    >
      <h2 className="font-display text-2xl font-semibold text-primary-deep">Perfil comercial</h2>
      <p className="text-sm text-muted-foreground">
        Guarde as informações que orientam a comunicação do seu negócio.
      </p>
      {loading ? (
        <p role="status">Carregando perfil comercial...</p>
      ) : error ? (
        <div role="alert">
          <p>Não foi possível carregar seu perfil comercial.</p>
          <Button variant="outline" onClick={() => setRetry((value) => value + 1)}>
            Tentar novamente
          </Button>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (pending.current) return;
            pending.current = true;
            setBusy(true);
            try {
              const sb = getSupabase();
              if (!sb) throw new Error("Conta indisponível");
              const { data, error } = await sb
                .from("business_profiles")
                .upsert(
                  {
                    user_id: userId,
                    audience: draft.audience.trim() || null,
                    communication_style: draft.communication_style.trim() || null,
                    description: draft.description.trim() || null,
                  },
                  { onConflict: "user_id" },
                )
                .select("user_id");
              if (error || !data?.length) throw error ?? new Error("Perfil indisponível");
              toast.success("Perfil comercial salvo!");
            } catch {
              toast.error("Não foi possível salvar seu perfil comercial.");
            } finally {
              pending.current = false;
              setBusy(false);
            }
          }}
        >
          <div>
            <Label htmlFor="business-audience">Quem compra de você?</Label>
            <Input
              id="business-audience"
              maxLength={500}
              value={draft.audience}
              onChange={(e) => setDraft({ ...draft, audience: e.target.value })}
              placeholder="Ex.: famílias preparando festas infantis"
            />
          </div>
          <div>
            <Label htmlFor="business-style">Como você gosta de se comunicar?</Label>
            <Input
              id="business-style"
              maxLength={300}
              value={draft.communication_style}
              onChange={(e) => setDraft({ ...draft, communication_style: e.target.value })}
              placeholder="Ex.: acolhedora, objetiva e sem emojis"
            />
          </div>
          <div>
            <Label htmlFor="business-description">Conte sobre seu negócio</Label>
            <textarea
              id="business-description"
              maxLength={2000}
              className="min-h-28 w-full rounded-xl border bg-background p-3 text-sm"
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
          </div>
          <Button type="submit" disabled={busy}>
            {busy ? "Salvando..." : "Salvar perfil comercial"}
          </Button>
        </form>
      )}
    </section>
  );
}
