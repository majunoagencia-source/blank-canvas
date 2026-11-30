import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyBox({ text, onCopy }: { text: string; onCopy?: () => void }) {
  return (
    <div className="rounded-2xl border bg-card p-5">
      <pre className="whitespace-pre-wrap font-sans text-sm" data-testid="output">{text}</pre>
      <Button
        className="mt-4"
        onClick={async () => {
          await navigator.clipboard.writeText(text).catch(() => undefined);
          toast.success("Texto copiado!");
          onCopy?.();
        }}
      >
        Copiar texto
      </Button>
    </div>
  );
}
