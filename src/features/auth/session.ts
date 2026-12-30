import {
  ApiError,
  type ApiErrorKind,
  apiRequest,
  type FetchLike,
  type RequestOptions,
} from "./api";

export type EndReason = "expired" | "security";

export type SessionState =
  | { status: "checking"; slow: boolean }
  /** `loggedOut`: la persona cerró la sesión, así que no se recuerda la sección en la que estaba. */
  | { status: "signedOut"; reason?: EndReason; loggedOut?: boolean }
  | { status: "signedIn"; userId: string }
  /** No se pudo saber si hay sesión; se reintenta con `start`. */
  | { status: "unreachable"; error: Exclude<ApiErrorKind, "api"> };

export type SessionMessage =
  { type: "signedIn" } | { type: "signedOut"; reason?: EndReason; loggedOut?: boolean };

export type SessionChannel = {
  postMessage(message: SessionMessage): void;
  onmessage: ((event: { data: SessionMessage }) => void) | null;
};

/** Ejecuta las tareas de una en una entre todas las pestañas. */
export type SessionLock = <T>(task: () => Promise<T>) => Promise<T>;

export type LoginValues = { email: string; password: string; remember: boolean };
export type RegisterValues = LoginValues & { displayName: string };

type Dependencies = { fetch: FetchLike; channel?: SessionChannel; lock?: SessionLock };

type Credentials = { userId: string; accessToken: string };

const END_REASONS: Record<string, EndReason> = {
  "AUTH.INVALID_REFRESH_TOKEN": "expired",
  "AUTH.POSSIBLE_TOKEN_THEFT": "security",
};

const ACCESS_REJECTED = ["AUTH.INVALID_TOKEN", "AUTH.MISSING_TOKEN"];

export type Session = ReturnType<typeof createSession>;

export function createSession({ fetch, channel, lock = (task) => task() }: Dependencies) {
  let state: SessionState = { status: "checking", slow: false };
  // solo en memoria: la credencial de larga duración está en una cookie que la página no lee
  let accessToken: string | undefined;
  let renewing: Promise<void> | undefined;
  let starting: Promise<void> | undefined;
  // cambia al entrar o salir, para descartar el resultado de una renovación anterior
  let epoch = 0;
  const listeners = new Set<() => void>();

  function setState(next: SessionState) {
    state = next;
    for (const listener of listeners) listener();
  }

  function open({ userId, accessToken: token }: Credentials) {
    epoch += 1;
    accessToken = token;
    setState({ status: "signedIn", userId });
  }

  function close(details: { reason?: EndReason; loggedOut?: boolean } = {}) {
    epoch += 1;
    accessToken = undefined;
    setState({
      status: "signedOut",
      ...(details.reason && { reason: details.reason }),
      ...(details.loggedOut && { loggedOut: true }),
    });
  }

  function renew(onSlow?: () => void): Promise<void> {
    renewing ??= lock(async () => {
      const startedAt = epoch;
      const wasSignedIn = state.status === "signedIn";
      // El servidor puede tardar un minuto en despertar. Se espera con una petición inofensiva: si la
      // página se recargara con la renovación pendiente, la cookie nueva se perdería y el backend
      // trataría la siguiente como un robo, cerrando todas las sesiones.
      await apiRequest(fetch, "/api/health", { onSlow });
      try {
        const credentials = (await apiRequest(fetch, "/api/auth/web/refresh", {
          method: "POST",
          onSlow,
        })) as Credentials;
        if (epoch === startedAt) open(credentials);
      } catch (error) {
        const reason = error instanceof ApiError ? END_REASONS[error.code ?? ""] : undefined;
        if (reason && epoch === startedAt) {
          // al arrancar no se distingue una sesión expirada de no haber entrado nunca
          close(wasSignedIn || reason === "security" ? { reason } : {});
          if (wasSignedIn) channel?.postMessage({ type: "signedOut", reason });
        }
        throw error;
      }
    }).finally(() => {
      renewing = undefined;
    });
    return renewing;
  }

  function start(): Promise<void> {
    if (state.status !== "signedIn") setState({ status: "checking", slow: false });
    starting ??= renew(() => {
      if (state.status === "checking") setState({ status: "checking", slow: true });
    })
      .catch((error: unknown) => {
        if (state.status !== "checking") return;
        const kind = error instanceof ApiError ? error.kind : "unavailable";
        setState({ status: "unreachable", error: kind === "api" ? "unavailable" : kind });
      })
      .finally(() => {
        starting = undefined;
      });
    return starting;
  }

  function enter(path: string, body: LoginValues, onSlow?: () => void): Promise<void> {
    return lock(async () => {
      const options = { method: "POST", body, onSlow };
      open((await apiRequest(fetch, path, options)) as Credentials);
      channel?.postMessage({ type: "signedIn" });
    });
  }

  async function request(path: string, options: RequestOptions = {}): Promise<unknown> {
    const used = accessToken;
    try {
      return await apiRequest(fetch, path, { ...options, accessToken: used });
    } catch (error) {
      if (!(error instanceof ApiError) || !ACCESS_REJECTED.includes(error.code ?? "")) throw error;
      // otra petición pudo renovar mientras esta esperaba
      if (accessToken === used) await renew(options.onSlow);
      return apiRequest(fetch, path, { ...options, accessToken });
    }
  }

  if (channel) {
    channel.onmessage = ({ data }) => {
      if (data.type === "signedOut") close({ reason: data.reason, loggedOut: data.loggedOut });
      // puede ser otra cuenta: se renueva para saber cuál
      else void renew().catch(() => {});
    };
  }

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    start,
    request,
    login: (values: LoginValues, onSlow?: () => void) =>
      enter("/api/auth/web/login", values, onSlow),
    register: (values: RegisterValues, onSlow?: () => void) =>
      enter("/api/auth/web/register", values, onSlow),
    /** Cierra solo la sesión de este navegador. Si falla, la sesión sigue abierta. */
    logout: () =>
      lock(async () => {
        await apiRequest(fetch, "/api/auth/web/logout", { method: "POST" });
        close({ loggedOut: true });
        channel?.postMessage({ type: "signedOut", loggedOut: true });
      }),
    /** Cierra todas las sesiones de la persona, también la de la app. */
    logoutAll: async () => {
      // fuera del candado: si el acceso caducó, `request` lo necesita para renovarlo
      await request("/api/auth/logout", { method: "POST" });
      await lock(async () => {
        // ya están cerradas: si esto falla solo queda una cookie inservible
        await apiRequest(fetch, "/api/auth/web/logout", { method: "POST" }).catch(() => {});
        close({ loggedOut: true });
        channel?.postMessage({ type: "signedOut", loggedOut: true });
      });
    },
  };
}
