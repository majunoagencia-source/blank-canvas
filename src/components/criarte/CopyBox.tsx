import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyBox({ text, onCopy }: { text: string; onCopy?: () => void }) {
  const [draft, setDraft] = useState<{ source: string; value: string } | null>(null);
  const value = draft?.source === text ? draft.value : text;
  return (
    <div className="space-y-3 rounded-2xl border bg-card p-5">
      <label htmlFor="commercial-output" className="block text-sm font-medium">Edite seu texto antes de enviar</label>
      <textarea id="commercial-output" className="min-h-48 w-full rounded-xl border bg-background p-3 text-sm" data-testid="output" value={value} onChange={(e) => setDraft({ source: text, value: e.target.value })} />
      <div className="flex flex-wrap gap-2">
        <Button disabled={!value.trim()} onClick={async () => {
          try { await navigator.clipboard.writeText(value); toast.success("Texto copiado!"); onCopy?.(); }
          catch { toast.error("Não foi possível copiar. Selecione o texto e copie manualmente."); }
        }}>Copiar texto</Button>
        <Button variant="outline" disabled={!value.trim()} onClick={() => window.open("https://wa.me/?text=" + encodeURIComponent(value), "_blank", "noopener,noreferrer")}>Abrir WhatsApp</Button>
        <Button variant="ghost" onClick={() => setDraft(null)} disabled={value === text}>Restaurar modelo</Button>
      </div>
    </div>
  );
}
