import type { Page } from "@playwright/test";

/** API simulada: en CI no hay backend. La sesión se recuerda entre recargas, como con la cookie. */
export async function mockApi(page: Page, { signedIn = false } = {}) {
  let active = signedIn;
  const session = { userId: "u1", accessToken: "a1" };
  await page.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/auth/web/login" || path === "/api/auth/web/register") active = true;
    else if (path !== "/api/auth/web/refresh") return route.fulfill({ status: 404, json: {} });
    if (active) return route.fulfill({ json: session });
    return route.fulfill({ status: 401, json: { error: "AUTH.INVALID_REFRESH_TOKEN" } });
  });
}
