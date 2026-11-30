import { ApiError, record, type GenerationRequest } from "./domain.ts";
export type Reservation = {
  state: string;
  reused?: boolean;
  output?: unknown;
  error_code?: string | null;
};
export type GenerationServices = {
  reserve: (request: GenerationRequest) => Promise<Reservation>;
  generate: (request: GenerationRequest) => Promise<string>;
  finish: (
    requestId: string,
    output: string | null,
    errorCode: string | null,
  ) => Promise<Reservation>;
};
function resultText(value: unknown): string {
  const text = record(value)["text"];
  if (typeof text !== "string" || !text.trim()) throw new ApiError(502, "INVALID_SAVED_RESPONSE");
  return text;
}
export async function runGeneration(
  request: GenerationRequest,
  services: GenerationServices,
): Promise<{ text: string; reused: boolean }> {
  const reservation = await services.reserve(request);
  if (reservation.reused) {
    if (reservation.state === "completed")
      return { text: resultText(reservation.output), reused: true };
    throw new ApiError(
      reservation.state === "pending" ? 409 : 422,
      reservation.state === "pending" ? "GENERATION_PENDING" : "GENERATION_FAILED",
    );
  }
  let text: string;
  try {
    text = await services.generate(request);
    const completed = await services.finish(request.requestId, text, null);
    if (completed.state !== "completed") throw new ApiError(409, "GENERATION_EXPIRED");
    return { text: resultText(completed.output), reused: false };
  } catch (error) {
    // Reconciliation is idempotent even if the completion committed but its response was lost.
    let reconciled: Reservation;
    try {
      reconciled = await services.finish(
        request.requestId,
        null,
        error instanceof ApiError ? error.code : "PROVIDER_ERROR",
      );
    } catch {
      throw new ApiError(503, "GENERATION_PENDING");
    }
    if (reconciled.state === "completed")
      return { text: resultText(reconciled.output), reused: true };
    throw new ApiError(
      error instanceof ApiError ? error.status : 502,
      "GENERATION_FAILED_REFUNDED",
    );
  }
}
