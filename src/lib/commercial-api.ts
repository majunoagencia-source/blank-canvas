import { FunctionsHttpError } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase";
const MESSAGES: Record<string, string> = {
  RATE_LIMIT: "Você atingiu o limite de solicitações. Aguarde um minuto antes de gerar novamente.",
  AUTH_REQUIRED: "Entre novamente para continuar.",
  ADMIN_REQUIRED: "Este acesso é exclusivo da administração.",
  AI_NOT_CONFIGURED:
    "A IA ainda não está disponível. Você pode continuar usando os modelos gratuitos.",
  INSUFFICIENT_CREDITS: "Seu saldo é insuficiente para esta geração.",
  PRODUCT_REQUIRED: "Informe o produto antes de gerar com IA.",
  INVALID_SALES_VALUES: "Informe preço e estoque válidos antes de gerar com IA.",
  GENERATION_PENDING:
    "A solicitação ainda está sendo conciliada. Aguarde e tente consultar novamente; a mesma solicitação não será cobrada duas vezes.",
  GENERATION_FAILED_REFUNDED: "A geração não foi concluída. Os créditos foram devolvidos.",
  GENERATION_FAILED: "Essa solicitação falhou. Inicie uma nova geração.",
  REQUEST_CONFLICT: "Esta solicitação já foi usada com outros dados.",
  INVALID_GRANT: "Revise a quantidade e o motivo dos créditos.",
  PLAN_UPDATE_FAILED: "Não foi possível atualizar o plano.",
  INVALID_PLAN: "Revise o nome, preço e franquia do plano.",
  ORIGIN_NOT_ALLOWED: "O acesso por este endereço ainda não está liberado.",
};
export class CommercialError extends Error {
  constructor(public code: string) {
    super(MESSAGES[code] ?? "Não foi possível concluir a solicitação. Tente novamente.");
  }
}
export async function commercialRequest<T>(body?: Record<string, unknown>): Promise<T> {
  const sb = getSupabase();
  if (!sb) throw new CommercialError("AUTH_REQUIRED");
  const { data, error } = await sb.functions.invoke(
    "commercial-api",
    body ? { body } : { method: "GET" },
  );
  if (error) {
    let code = "NETWORK_ERROR";
    if (error instanceof FunctionsHttpError) {
      try {
        const response = await error.context.json();
        if (typeof response?.error === "string") code = response.error;
      } catch {
        /* A broken response must not expose provider details. */
      }
    }
    throw new CommercialError(code);
  }
  return data as T;
}
