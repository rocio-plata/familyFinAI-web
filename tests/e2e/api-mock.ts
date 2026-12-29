import type { BrowserContext, Page } from "@playwright/test";

/** API simulada: en CI no hay backend. La sesión se recuerda entre recargas, como con la cookie. */
export async function mockApi(target: Page | BrowserContext, { signedIn = false, delay = 0 } = {}) {
  let active = signedIn;
  const session = { userId: "u1", accessToken: "a1" };
  await target.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    // como un servidor suspendido: tarda la primera respuesta
    if (path === "/api/health") {
      if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
      return route.fulfill({ json: { status: "ok" } });
    }
    if (path === "/api/auth/web/login" || path === "/api/auth/web/register") active = true;
    else if (path === "/api/auth/web/logout") {
      active = false;
      return route.fulfill({ status: 204 });
    } else if (path !== "/api/auth/web/refresh") return route.fulfill({ status: 404, json: {} });
    if (active) return route.fulfill({ json: session });
    return route.fulfill({ status: 401, json: { error: "AUTH.INVALID_REFRESH_TOKEN" } });
  });
}
