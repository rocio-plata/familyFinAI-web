import { ApiError } from "../features/auth/api";
import { texts } from "./i18n/es";

/** El código de dominio del backend, o vacío. Su prefijo varía: comparar por el final. */
export const errorCode = (failure: unknown) =>
  failure instanceof ApiError ? (failure.code ?? "") : "";

export const problemText = (failure: unknown) =>
  failure instanceof ApiError && failure.kind === "network"
    ? texts.auth.errors.offline
    : texts.auth.errors.generic;
