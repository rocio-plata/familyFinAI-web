export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export const SLOW_AFTER_MS = 5_000;
export const TIMEOUT_AFTER_MS = 90_000;

export type ApiErrorKind =
  | "network"
  | "timeout"
  /** El servidor no respondió como la API (suspendido, 5xx o respuesta ilegible). */
  | "unavailable"
  /** Rechazo con código de dominio. */
  | "api";

export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    readonly status?: number,
    readonly code?: string,
    /** En una transferencia, de cuál de las dos partes es el rechazo. */
    readonly side?: string,
  ) {
    super(code ?? kind);
    this.name = "ApiError";
  }
}

export type RequestOptions = {
  method?: string;
  body?: unknown;
  accessToken?: string;
  /** Se llama si la respuesta tarda: el backend puede estar despertando. */
  onSlow?: () => void;
};

export async function apiRequest(
  fetch: FetchLike,
  path: string,
  { method = "GET", body, accessToken, onSlow }: RequestOptions = {},
): Promise<unknown> {
  const headers: Record<string, string> = { "X-FamilyFin-Web": "1" };
  // un archivo va como formulario y el navegador pone su tipo
  const form = body instanceof FormData;
  if (body !== undefined && !form) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const abort = new AbortController();
  const slow = onSlow ? setTimeout(onSlow, SLOW_AFTER_MS) : undefined;
  const timeout = setTimeout(() => abort.abort(), TIMEOUT_AFTER_MS);

  let status: number;
  let text: string;
  try {
    const response = await fetch(path, {
      method,
      headers,
      body: form ? body : body === undefined ? undefined : JSON.stringify(body),
      signal: abort.signal,
      credentials: "same-origin",
    });
    status = response.status;
    text = await response.text();
  } catch {
    throw new ApiError(abort.signal.aborted ? "timeout" : "network");
  } finally {
    clearTimeout(slow);
    clearTimeout(timeout);
  }

  if (status === 204) return undefined;

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ApiError("unavailable", status);
  }

  if (status >= 200 && status < 300) return data;

  const code = (data as { error?: unknown } | null)?.error;
  if (status >= 500 || typeof code !== "string") throw new ApiError("unavailable", status);
  const side = (data as { details?: { side?: unknown } }).details?.side;
  throw new ApiError("api", status, code, typeof side === "string" ? side : undefined);
}
