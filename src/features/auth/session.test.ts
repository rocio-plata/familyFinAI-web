import { afterEach, describe, expect, test, vi } from "vitest";
import { ApiError } from "./api";
import { createSession, type SessionChannel, type SessionMessage } from "./session";

type Reply = { status: number; body?: unknown } | "network";

const json = (status: number, body?: unknown): Reply => ({ status, body });
const signedIn = (token: string, userId = "u1") => json(200, { userId, accessToken: token });
const failure = (status: number, error: string) => json(status, { error, message: "x" });

// cada ruta consume sus respuestas en orden
function fakeFetch(routes: Record<string, Reply[]>) {
  const calls: { path: string; token: string | null; body: unknown }[] = [];
  const order: string[] = [];
  const fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input);
    order.push(path);
    if (path === HEALTH) return new Response(JSON.stringify({ status: "ok" }));
    const headers = new Headers(init?.headers);
    calls.push({
      path,
      token: headers.get("authorization"),
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    });
    expect(headers.get("x-familyfin-web")).toBe("1");
    const reply = routes[path]?.shift();
    if (!reply) throw new Error(`Sin respuesta para ${path}`);
    if (reply === "network") throw new TypeError("Failed to fetch");
    return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
      status: reply.status,
    });
  });
  const count = (path: string) => calls.filter((call) => call.path === path).length;
  return { fetch, calls, count, order };
}

// canales enlazados, como dos pestañas del mismo navegador
function channelPair(): [SessionChannel, SessionChannel] {
  const a: SessionChannel = { onmessage: null, postMessage: (m) => deliver(b, m) };
  const b: SessionChannel = { onmessage: null, postMessage: (m) => deliver(a, m) };
  const deliver = (to: SessionChannel, data: SessionMessage) => to.onmessage?.({ data });
  return [a, b];
}

const REFRESH = "/api/auth/web/refresh";
const HEALTH = "/api/health";
const LOGIN = "/api/auth/web/login";
const LOGOUT = "/api/auth/web/logout";
const DATA = "/api/me/families";

afterEach(() => vi.useRealTimers());

describe("arranque", () => {
  test("despierta el servidor antes de enviar la renovación", async () => {
    // una renovación cortada por una recarga mientras el servidor despierta se tomaría por un robo
    const api = fakeFetch({ [REFRESH]: [signedIn("a1")] });
    const session = createSession({ fetch: api.fetch });

    await session.start();

    expect(api.order).toEqual([HEALTH, REFRESH]);
  });

  test("con cookie válida queda con sesión", async () => {
    const api = fakeFetch({ [REFRESH]: [signedIn("a1")] });
    const session = createSession({ fetch: api.fetch });

    await session.start();

    expect(session.getState()).toEqual({ status: "signedIn", userId: "u1" });
  });

  test("sin sesión previa no muestra ningún motivo", async () => {
    const api = fakeFetch({ [REFRESH]: [failure(401, "AUTH.INVALID_REFRESH_TOKEN")] });
    const session = createSession({ fetch: api.fetch });

    await session.start();

    expect(session.getState()).toEqual({ status: "signedOut" });
  });

  test("con una sesión revocada avisa del cierre por seguridad", async () => {
    const api = fakeFetch({ [REFRESH]: [failure(401, "AUTH.POSSIBLE_TOKEN_THEFT")] });
    const session = createSession({ fetch: api.fetch });

    await session.start();

    expect(session.getState()).toEqual({ status: "signedOut", reason: "security" });
  });

  test("sin red no da la sesión por cerrada y se puede reintentar", async () => {
    const api = fakeFetch({ [REFRESH]: ["network", signedIn("a1")] });
    const session = createSession({ fetch: api.fetch });

    await session.start();
    expect(session.getState()).toEqual({ status: "unreachable", error: "network" });

    await session.start();
    expect(session.getState().status).toBe("signedIn");
  });

  test("dos arranques a la vez renuevan una sola vez", async () => {
    const api = fakeFetch({ [REFRESH]: [signedIn("a1")] });
    const session = createSession({ fetch: api.fetch });

    await Promise.all([session.start(), session.start()]);

    expect(api.count(REFRESH)).toBe(1);
  });

  test("avisa si tarda y falla a los 90 segundos", async () => {
    vi.useFakeTimers();
    const fetch = (_: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("", "AbortError")));
      });
    const session = createSession({ fetch });

    const started = session.start();
    await vi.advanceTimersByTimeAsync(4_999);
    expect(session.getState()).toEqual({ status: "checking", slow: false });
    await vi.advanceTimersByTimeAsync(1);
    expect(session.getState()).toEqual({ status: "checking", slow: true });
    await vi.advanceTimersByTimeAsync(85_000);
    await started;
    expect(session.getState()).toEqual({ status: "unreachable", error: "timeout" });
  });
});

describe("acceso y cierre", () => {
  test("al entrar envía la elección de mantener la sesión", async () => {
    const api = fakeFetch({ [LOGIN]: [signedIn("a1")] });
    const session = createSession({ fetch: api.fetch });

    await session.login({ email: "a@b.cl", password: "secreta12", remember: false });

    expect(api.calls[0]?.body).toEqual({
      email: "a@b.cl",
      password: "secreta12",
      remember: false,
    });
    expect(session.getState()).toEqual({ status: "signedIn", userId: "u1" });
  });

  test("un acceso rechazado entrega el código y no cambia el estado", async () => {
    const api = fakeFetch({ [LOGIN]: [failure(401, "IDENTITY.INVALID_CREDENTIALS")] });
    const session = createSession({ fetch: api.fetch });

    const login = session.login({ email: "a@b.cl", password: "mala", remember: true });

    await expect(login).rejects.toMatchObject({ code: "IDENTITY.INVALID_CREDENTIALS" });
    expect(session.getState().status).toBe("checking");
  });

  test("cerrar sesión sin red mantiene la sesión", async () => {
    const api = fakeFetch({ [REFRESH]: [signedIn("a1")], [LOGOUT]: ["network"] });
    const session = createSession({ fetch: api.fetch });
    await session.start();

    await expect(session.logout()).rejects.toBeInstanceOf(ApiError);

    expect(session.getState().status).toBe("signedIn");
  });

  test("cerrar e iniciar sesión se reflejan en otra pestaña", async () => {
    const [first, second] = channelPair();
    const api = fakeFetch({
      [REFRESH]: [signedIn("a1"), signedIn("b1"), signedIn("b2", "u2")],
      [LOGOUT]: [json(204)],
      [LOGIN]: [signedIn("a2", "u2")],
    });
    const one = createSession({ fetch: api.fetch, channel: first });
    const two = createSession({ fetch: api.fetch, channel: second });
    await one.start();
    await two.start();

    await one.logout();
    expect(two.getState()).toEqual({ status: "signedOut", loggedOut: true });

    await one.login({ email: "c@d.cl", password: "secreta12", remember: true });
    await vi.waitFor(() => expect(two.getState()).toEqual({ status: "signedIn", userId: "u2" }));
  });
});

describe("peticiones con sesión", () => {
  async function started(routes: Record<string, Reply[]>) {
    const api = fakeFetch({ ...routes, [REFRESH]: [signedIn("a1"), ...(routes[REFRESH] ?? [])] });
    const session = createSession({ fetch: api.fetch });
    await session.start();
    return { api, session };
  }
  const expired = () => failure(401, "AUTH.INVALID_TOKEN");

  test("varias peticiones con el acceso caducado renuevan una sola vez", async () => {
    const { api, session } = await started({
      [DATA]: [expired(), expired(), json(200, [1]), json(200, [2])],
      [REFRESH]: [signedIn("a2")],
    });

    const results = await Promise.all([session.request(DATA), session.request(DATA)]);

    expect(results).toEqual([[1], [2]]);
    expect(api.count(REFRESH)).toBe(2);
    expect(api.calls.at(-1)?.token).toBe("Bearer a2");
  });

  test("una contraseña actual incorrecta no renueva la sesión", async () => {
    const { api, session } = await started({
      [DATA]: [failure(401, "IDENTITY.INVALID_CREDENTIALS")],
    });

    await expect(session.request(DATA)).rejects.toMatchObject({
      code: "IDENTITY.INVALID_CREDENTIALS",
    });
    expect(api.count(REFRESH)).toBe(1);
  });

  test("si la sesión expiró mientras se usaba, lo indica", async () => {
    const { session } = await started({
      [DATA]: [expired()],
      [REFRESH]: [failure(401, "AUTH.INVALID_REFRESH_TOKEN")],
    });

    await expect(session.request(DATA)).rejects.toBeInstanceOf(ApiError);

    expect(session.getState()).toEqual({ status: "signedOut", reason: "expired" });
  });

  test("un fallo de red al renovar no cierra la sesión", async () => {
    const { session } = await started({ [DATA]: [expired()], [REFRESH]: ["network"] });

    await expect(session.request(DATA)).rejects.toMatchObject({ kind: "network" });

    expect(session.getState().status).toBe("signedIn");
  });

  test("un error del servidor al renovar no cierra la sesión", async () => {
    const { session } = await started({ [DATA]: [expired()], [REFRESH]: [json(502)] });

    await expect(session.request(DATA)).rejects.toMatchObject({ kind: "unavailable" });

    expect(session.getState().status).toBe("signedIn");
  });
});
