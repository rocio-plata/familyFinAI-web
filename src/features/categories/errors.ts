import { texts } from "../../shared/i18n/es";
import { ApiError } from "../auth/api";

/** Rechazos que cierran lo que se estaba haciendo: ya no hay permiso o la categoría no existe. */
export type Rejection = "role" | "gone";

// el backend antepone FINANCIAL_TRACKING y el contrato antiguo, FINANCIAL: se compara el final
export const errorCode = (failure: unknown) =>
  failure instanceof ApiError ? (failure.code ?? "") : "";

export function isRejection(failure: unknown): Rejection | undefined {
  const code = errorCode(failure);
  if (code === "FAMILY.INSUFFICIENT_ROLE") return "role";
  if (code.endsWith(".CATEGORY_NOT_FOUND")) return "gone";
}

export const problemText = (failure: unknown) =>
  failure instanceof ApiError && failure.kind === "network"
    ? texts.auth.errors.offline
    : texts.auth.errors.generic;
