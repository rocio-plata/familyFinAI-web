// API simulada para los tests de componentes.
export type Reply = { status: number; body?: unknown } | "network" | "pending";

export const signedIn: Reply = { status: 200, body: { userId: "u1", accessToken: "a1" } };
export const signedOut: Reply = { status: 401, body: { error: "AUTH.INVALID_REFRESH_TOKEN" } };
export const failure = (status: number, error: string): Reply => ({ status, body: { error } });

export function fakeApi(routes: Record<string, Reply[]>) {
  const calls: { path: string; body: unknown }[] = [];
  async function fetch(path: string, init?: RequestInit) {
    if (path === "/api/health") return new Response(JSON.stringify({ status: "ok" }));
    const body =
      init?.body instanceof FormData
        ? init.body
        : init?.body
          ? JSON.parse(String(init.body))
          : undefined;
    calls.push({ path, body });
    // los datos de la persona que una prueba no configura se quedan cargando y no se registran
    if (!routes[path] && path.startsWith("/api/me/")) {
      calls.pop();
      return new Promise<Response>(() => {});
    }
    const reply = routes[path]?.shift();
    if (!reply) throw new Error(`Sin respuesta para ${path}`);
    if (reply === "network") throw new TypeError("Failed to fetch");
    if (reply === "pending") return new Promise<Response>(() => {});
    return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
      status: reply.status,
    });
  }
  return { fetch, calls };
}
