import { useId, useRef, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getSupabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyBox({
  text,
  onCopy,
  tool = "Texto comercial",
}: {
  text: string;
  onCopy?: () => void;
  tool?: string;
}) {
  const outputId = useId();
  const pending = useRef(false);
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<{ source: string; value: string } | null>(null);
  const value = draft?.source === text ? draft.value : text;
  return (
    <div className="space-y-3 rounded-2xl border bg-card p-5">
      <label htmlFor={outputId} className="block text-sm font-medium">
        Edite seu texto antes de enviar
      </label>
      <textarea
        id={outputId}
        maxLength={30000}
        className="min-h-48 w-full rounded-xl border bg-background p-3 text-sm"
        data-testid="output"
        value={value}
        onChange={(e) => setDraft({ source: text, value: e.target.value })}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={!value.trim()}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              toast.success("Texto copiado!");
              onCopy?.();
            } catch {
              toast.error("Não foi possível copiar. Selecione o texto e copie manualmente.");
            }
          }}
        >
          Copiar texto
        </Button>
        <Button
          variant="outline"
          disabled={!value.trim()}
          onClick={() =>
            window.open(
              "https://wa.me/?text=" + encodeURIComponent(value),
              "_blank",
              "noopener,noreferrer",
            )
          }
        >
          Abrir WhatsApp
        </Button>
        <Button
          variant="outline"
          disabled={!user || saving || !value.trim()}
          onClick={async () => {
            if (!user || pending.current) return;
            const sb = getSupabase();
            if (!sb) return;
            pending.current = true;
            setSaving(true);
            try {
              const { error } = await sb.from("saved_contents").insert({
                user_id: user.id,
                tool,
                title: value.trim().slice(0, 80),
                content: value,
              });
              if (error) throw error;
              toast.success("Conteúdo salvo na sua conta!");
            } catch {
              toast.error("Não foi possível salvar o conteúdo.");
            } finally {
              pending.current = false;
              setSaving(false);
            }
          }}
        >
          {saving ? "Salvando..." : "Salvar na conta"}
        </Button>
        <Button variant="ghost" onClick={() => setDraft(null)} disabled={value === text}>
          Restaurar modelo
        </Button>
      </div>
      {!user && (
        <p className="text-xs text-muted-foreground">Entre na sua conta para salvar seus textos.</p>
      )}
    </div>
  );
}
