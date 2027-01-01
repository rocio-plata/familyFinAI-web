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

// siempre del día en curso, para que caigan en el mes que se abre
const today = new Date().toISOString();
const movement = (id: string, type: string, title: string, amount: number, categoryId: string) => ({
  id,
  type,
  title,
  categoryId,
  tagId: null,
  amount: { amount, currency: "CLP" },
  recordedBy: "u1",
  occurredOn: today,
  createdAt: today,
  transfer: null,
});

export const movements = [
  movement("i1", "EXPENSE", "Compra semanal en el supermercado del barrio", 25990, "c1"),
  movement("i2", "INCOME", "Reembolso", 500000, "c1"),
];

export const members = [{ userId: "u1", role: "OWNER", displayName: "Ana" }];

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
    } else if (path === "/api/families/f1/budgets") {
      return route.fulfill({
        json: [
          {
            id: "b1",
            categoryId: categories[0]?.id,
            period: "2026-12",
            limitAmount: { amount: 200000, currency: "CLP" },
          },
        ],
      });
    } else if (path === "/api/families/f1/ai-usage") {
      return route.fulfill({
        json: { limit: 30, used: 1, remaining: 29, resetsAt: "2030-01-01T03:00:00Z" },
      });
    } else if (path === "/api/families/f1/suggestions/receipt") {
      return route.fulfill({
        status: 201,
        json: {
          id: "r1",
          source: "RECEIPT",
          type: "EXPENSE",
          amount: { amount: 4200, currency: "CLP" },
          categoryId: null,
          tagId: null,
          occurredOn: "2026-01-15T12:00:00Z",
          title: "Feria",
          merchantName: "Feria",
          confidence: 0.5,
          expiresAt: "2030-01-01T03:00:00Z",
          transfer: null,
        },
      });
    } else if (path === "/api/families/f1/suggestions") {
      return route.fulfill({
        json: [
          {
            id: "s1",
            source: "TEXT",
            type: "EXPENSE",
            amount: { amount: 18500, currency: "CLP" },
            categoryId: "c1",
            tagId: null,
            occurredOn: "2026-01-15T12:00:00Z",
            title: "Farmacia",
            rawInput: "gasté 18500 en la farmacia del barrio para los remedios",
            confidence: 0.5,
            expiresAt: "2030-01-01T03:00:00Z",
            transfer: null,
          },
        ],
      });
    } else if (path === "/api/families/f1/categories") {
      return route.fulfill({ json: categories });
    } else if (path === "/api/families/f1/items") {
      return route.fulfill({ json: movements });
    } else if (path === "/api/families/f1/items/i1") {
      return route.fulfill({ json: movements[0] });
    } else if (path === "/api/families/f1/deletion-impact") {
      return route.fulfill({
        json: {
          items: 128,
          budgets: 6,
          categories: 14,
          paymentMethods: 4,
          members: 3,
          transfers: 2,
        },
      });
    } else if (path === "/api/families/f1/members") {
      return route.fulfill({ json: members });
    } else if (path === "/api/families/f1/payment-methods") {
      return route.fulfill({ json: paymentMethods });
    } else if (path === "/api/families/f1/settings") {
      return route.fulfill({ json: { currencyLocked: false, currencyLockReasons: [] } });
    } else if (path === "/api/families/f1/me/default-payment-method") {
      return route.fulfill({
        json: { paymentMethodId: "m1", paymentMethod: paymentMethods[0] },
      });
    } else if (path === "/api/families/f1/invitations") {
      return route.fulfill({
        json: [
          {
            id: "s1",
            invitedEmail: "una.persona.con.un.correo.muy.largo@example.com",
            role: "MEMBER",
            expiresAt: "2099-01-01T12:00:00.000Z",
          },
        ],
      });
    } else if (path === "/api/me/notifications") {
      const family = { id: "f9", name: "Familia de la playa" };
      const actor = { displayName: "Beto" };
      const createdAt = "2026-12-29T12:00:00.000Z";
      const invitation = {
        id: "r1",
        role: "MEMBER",
        status: "PENDING",
        expiresAt: "2099-01-01T12:00:00.000Z",
      };
      return route.fulfill({
        json: {
          items: [
            {
              id: "r1",
              type: "INVITATION_RECEIVED",
              isRead: false,
              createdAt,
              family,
              actor,
              invitation,
            },
            { id: "n1", type: "INVITATION_ACCEPTED", isRead: false, createdAt, family, actor },
          ],
          total: 2,
          limit: 20,
          offset: 0,
        },
      });
    } else if (path === "/api/me/notifications/unread-count") {
      return route.fulfill({ json: { count: 3 } });
    } else if (path !== "/api/auth/web/refresh") return route.fulfill({ status: 404, json: {} });
    if (active) return route.fulfill({ json: session });
    return route.fulfill({ status: 401, json: { error: "AUTH.INVALID_REFRESH_TOKEN" } });
  });
}
