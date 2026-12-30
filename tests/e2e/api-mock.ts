import type { BrowserContext, Page } from "@playwright/test";

export const families = [
  { familyId: "f1", name: "Familia Uno", role: "OWNER" },
  { familyId: "f2", name: "Familia Dos", role: "MEMBER" },
];

export const categories = [
  {
    id: "c1",
    type: "EXPENSE",
    name: "Alimentación",
    icon: "restaurant",
    color: "teal",
    status: "ACTIVE",
    displayOrder: 0,
    tags: [{ id: "t1", name: "Supermercado", status: "ACTIVE", displayOrder: 0 }],
  },
  { id: "c2", type: "EXPENSE", name: "Casa", status: "ACTIVE", displayOrder: 1, tags: [] },
  {
    id: "c3",
    type: "EXPENSE",
    name: "Cine",
    status: "DEPRECATED",
    deprecatedAt: "2026-09-15T12:00:00.000Z",
    displayOrder: 2,
    tags: [],
  },
];

export const paymentMethods = [
  { id: "m1", name: "Efectivo", status: "ACTIVE" },
  { id: "m2", name: "Tarjeta de crédito", status: "ACTIVE" },
  { id: "m3", name: "Cheque", status: "DEPRECATED" },
];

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
    else if (path === "/api/auth/logout") return route.fulfill({ status: 204 });
    else if (path === "/api/auth/web/logout") {
      active = false;
      return route.fulfill({ status: 204 });
    } else if (path === "/api/me/families") return route.fulfill({ json: families });
    else if (path === "/api/me/profile") {
      return route.fulfill({ json: { email: "ana@example.com", displayName: "Ana" } });
    } else if (path === "/api/families/f1/categories") {
      return route.fulfill({ json: categories });
    } else if (path === "/api/families/f1/payment-methods") {
      return route.fulfill({ json: paymentMethods });
    } else if (path === "/api/me/notifications/unread-count") {
      return route.fulfill({ json: { count: 3 } });
    } else if (path !== "/api/auth/web/refresh") return route.fulfill({ status: 404, json: {} });
    if (active) return route.fulfill({ json: session });
    return route.fulfill({ status: 401, json: { error: "AUTH.INVALID_REFRESH_TOKEN" } });
  });
}
