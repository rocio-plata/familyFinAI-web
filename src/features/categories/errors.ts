import { errorCode } from "../../shared/errors";

/** Rechazos que cierran lo que se estaba haciendo: ya no hay permiso o la categoría no existe. */
export type Rejection = "role" | "gone";

export function isRejection(failure: unknown): Rejection | undefined {
  const code = errorCode(failure);
  if (code === "FAMILY.INSUFFICIENT_ROLE") return "role";
  if (code.endsWith(".CATEGORY_NOT_FOUND")) return "gone";
}
