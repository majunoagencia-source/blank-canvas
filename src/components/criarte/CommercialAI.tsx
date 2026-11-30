import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { CommercialError, commercialRequest } from "@/lib/commercial-api";
import { CopyBox } from "@/components/criarte/CopyBox";
import { Button } from "@/components/ui/button";

type Tool = "anuncio" | "mensagem" | "vender-hoje";
export function CommercialAI({
  tool,
  input,
}: {
  tool: Tool;
  input: Record<string, string | number | boolean>;
}) {
  const { user } = useAuth();
  return (
    <section
      className="mt-6 space-y-3 rounded-2xl border bg-card p-5"
      aria-label="Assistente de IA"
    >
      <h2 className="font-display text-2xl font-semibold text-primary-deep">Personalizar com IA</h2>
      <p className="text-sm text-muted-foreground">
        A IA usa os dados preenchidos e seu perfil comercial para criar uma alternativa. Revise o
        texto antes de enviar. Cada geração concluída usa 1 crédito.
      </p>
      {user ? (
        <Generator key={`${user.id}:${tool}`} userId={user.id} tool={tool} input={input} />
      ) : (
        <p className="text-sm">Entre na sua conta para consultar a disponibilidade da IA.</p>
      )}
    </section>
  );
}
function Generator({
  userId,
  tool,
  input,
}: {
  userId: string;
  tool: Tool;
  input: Record<string, string | number | boolean>;
}) {
  const { refreshProfile } = useAuth();
  const [available, setAvailable] = useState<boolean | null>(null);
  const [checkingError, setCheckingError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<{ source: string; text: string } | null>(null);
  const pending = useRef(false),
    request = useRef<{ source: string; id: string } | null>(null);
  const source = JSON.stringify(input);
  useEffect(() => {
    let active = true;
    setCheckingError(false);
    void commercialRequest<{ aiConfigured: boolean }>()
      .then((value) => {
        if (active) setAvailable(value.aiConfigured);
      })
      .catch(() => {
        if (active) setCheckingError(true);
      });
    return () => {
      active = false;
    };
  }, [retry]);
  async function generate() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError(null);
    const storeKey = `criarte.ai.pending:${userId}:${tool}`;
    try {
      const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source));
      const fingerprint = Array.from(new Uint8Array(bytes))
        .map((value) => value.toString(16).padStart(2, "0"))
        .join("");
      if (request.current?.source !== source) {
        let stored: { fingerprint?: string; id?: string } | null = null;
        try {
          stored = JSON.parse(sessionStorage.getItem(storeKey) ?? "null");
        } catch {
          /* Memory-only retries still work without storage. */
        }
        request.current = {
          source,
          id:
            stored?.fingerprint === fingerprint && typeof stored.id === "string"
              ? stored.id
              : crypto.randomUUID(),
        };
        try {
          sessionStorage.setItem(storeKey, JSON.stringify({ fingerprint, id: request.current.id }));
        } catch {
          /* Optional local retry recovery. */
        }
      }
      const result = await commercialRequest<{ text: string }>({
        action: "generate",
        requestId: request.current.id,
        tool,
        input,
      });
      setOutput({ source, text: result.text });
      request.current = null;
      try {
        sessionStorage.removeItem(storeKey);
      } catch {
        /* Optional storage. */
      }
    } catch (error) {
      setError(
        error instanceof CommercialError
          ? error.message
          : "Não foi possível conectar. Tente novamente com a mesma solicitação.",
      );
      if (
        error instanceof CommercialError &&
        [
          "GENERATION_FAILED_REFUNDED",
          "GENERATION_FAILED",
          "INSUFFICIENT_CREDITS",
          "PRODUCT_REQUIRED",
          "INVALID_SALES_VALUES",
          "AI_NOT_CONFIGURED",
        ].includes(error.code)
      ) {
        request.current = null;
        try {
          sessionStorage.removeItem(storeKey);
        } catch {
          /* Optional storage. */
        }
      }
    } finally {
      pending.current = false;
      setBusy(false);
      await refreshProfile();
    }
  }
  return (
    <>
      {checkingError ? (
        <div role="alert">
          <p className="text-sm">Não foi possível verificar a disponibilidade da IA.</p>
          <Button size="sm" variant="outline" onClick={() => setRetry((value) => value + 1)}>
            Tentar novamente
          </Button>
        </div>
      ) : available === null ? (
        <p role="status" className="text-sm">
          Verificando disponibilidade...
        </p>
      ) : !available ? (
        <p role="status" className="text-sm text-muted-foreground">
          A IA ainda não está disponível. Os modelos gratuitos continuam funcionando.
        </p>
      ) : (
        <Button type="button" disabled={busy} onClick={() => void generate()}>
          {busy ? "Gerando conteúdo..." : "Gerar com IA · 1 crédito"}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {output?.source === source && <CopyBox tool={`IA · ${tool}`} text={output.text} />}
    </>
  );
}
