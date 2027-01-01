import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { texts } from "../../shared/i18n/es";
import { fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";

// los destacados piden sus propios datos y tienen sus pruebas
vi.mock("./MonthHighlights", () => ({ MonthHighlights: () => null }));
vi.mock("../proposals/Proposals", () => ({ Proposals: () => null }));

const t = texts.ai;
const form = texts.movements.transfer;
const ok = (body: unknown): Reply => ({ status: 200, body });
const many = (reply: Reply) => Array.from({ length: 8 }, () => reply);
const listPath = "/api/families/f1/suggestions";
const category = (id: string, type: string, name: string, status = "ACTIVE") => ({
  id,
  type,
  name,
  status,
  displayOrder: 0,
  tags: [],
});
const method = ok([{ id: "m1", name: "Transferencia", status: "ACTIVE" }]);
const suggestion = (transfer: object, more: object = {}) => ({
  id: "s1",
  source: "TEXT",
  type: "EXPENSE",
  amount: { amount: 50000, currency: "CLP" },
  categoryId: "c1",
  tagId: null,
  occurredOn: new Date().toISOString(),
  title: "Arriendo",
  rawInput: "pasé 50 mil a Casa",
  confidence: 0.9,
  expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
  transfer: { direction: "OUT", counterpartFamilyId: "f2", issue: null, ...transfer },
  ...more,
});

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(one: object, routes: Record<string, Reply[]> = {}, previous = "i9") {
  // la consulta del último año lleva fechas: se responde a cualquiera
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [
      ok([
        { familyId: "f1", name: "Personal", role: "OWNER", defaultCurrency: "CLP" },
        { familyId: "f2", name: "Casa", role: "OWNER", defaultCurrency: "CLP" },
      ]),
    ],
    "/api/families/f1/ai-usage": many(
      ok({ limit: 30, remaining: 20, resetsAt: "2026-12-31T03:00:00Z" }),
    ),
    [listPath]: [ok([one]), ...many(ok([]))],
    "/api/families/f1/categories?includeDeprecated=true": many(
      ok([category("c1", "EXPENSE", "Hogar")]),
    ),
    "/api/families/f2/categories?includeDeprecated=true": many(
      ok([category("d1", "INCOME", "Aportes"), category("d2", "INCOME", "Otros")]),
    ),
    "/api/families/f1/payment-methods?includeDeprecated=true": many(method),
    "/api/families/f2/payment-methods?includeDeprecated=true": many(method),
    "/api/families/f1/me/default-payment-method": many(ok({ paymentMethodId: null })),
    ...(previous && {
      "/api/families/f1/transfers/t1": many(
        ok({ id: "t1", own: {}, counterpart: { categoryId: "d1", tagId: null } }),
      ),
    }),
    ...routes,
  });
  const fetch = (path: string, init?: RequestInit) => {
    if (!path.startsWith("/api/families/f1/items?")) return api.fetch(path, init);
    const items = previous
      ? [
          {
            id: previous,
            occurredOn: new Date().toISOString(),
            transfer: { id: "t1", direction: "OUT", counterpartFamilyId: "f2" },
          },
        ]
      : [];
    return Promise.resolve(new Response(JSON.stringify(items)));
  };
  const session = createSession({ fetch });
  await session.start();
  renderApp(session, "/ia");
  await userEvent.click(
    await screen
      .findByRole("link", { name: t.transferTo("Casa") })
      .catch(() => screen.findByRole("link", { name: t.transferTo(t.otherFamily) })),
  );
  return api;
}

const dialog = () => screen.findByRole("dialog", { name: t.review.title });
const side = async (name: string) =>
  within(await within(await dialog()).findByRole("group", { name }));
const confirm = async () =>
  userEvent.click(within(await dialog()).getByRole("button", { name: t.review.confirm }));
const checked = (radio: HTMLElement) => (radio as HTMLInputElement).checked;

describe("IA: transferencia sugerida", () => {
  test("CA-09 se revisa con las dos partes y se confirma", async () => {
    const api = await open(suggestion({}), {
      [`${listPath}/s1/confirm`]: [{ status: 201, body: {} }],
    });
    const other = await side(form.into("Casa"));
    await waitFor(async () =>
      expect(checked(await other.findByRole("radio", { name: "Aportes" }))).toBe(true),
    );
    await confirm();
    await screen.findByText(form.saved);
    expect(api.calls.find(({ path }) => path.endsWith("/confirm"))?.body).toMatchObject({
      amount: 50000,
      currency: "CLP",
      categoryId: "c1",
      tagId: null,
      paymentMethodId: "m1",
      title: "Arriendo",
      transfer: {
        direction: "OUT",
        counterpartFamilyId: "f2",
        counterpart: { categoryId: "d1", paymentMethodId: "m1" },
      },
    });
  });

  test("se avisa de que los nombres de las otras familias van a la IA", async () => {
    await open(suggestion({}));
    screen.getByText(t.privacyFamilies, { exact: false });
  });

  test("sin una transferencia anterior, la otra categoría se elige a mano", async () => {
    await open(suggestion({}), {}, "");
    const other = await side(form.into("Casa"));
    expect(checked(await other.findByRole("radio", { name: "Aportes" }))).toBe(false);
    await confirm();
    await within(await dialog()).findByText(form.categoryRequired("Casa"));
  });

  test("si la familia no está clara se explica y queda sin elegir", async () => {
    await open(suggestion({ counterpartFamilyId: null, issue: "AMBIGUOUS_FAMILY" }));
    const view = within(await dialog());
    view.getByText(t.review.issues.AMBIGUOUS_FAMILY);
    expect(
      (view.getByRole("combobox", { name: form.destination }) as HTMLSelectElement).value,
    ).toBe("");
  });

  test("se puede cambiar a gasto y volver a transferencia sin perder lo escrito", async () => {
    await open(suggestion({}));
    let view = within(await dialog());
    const concept = view.getByRole("textbox", { name: texts.movements.form.concept });
    await userEvent.clear(concept);
    await userEvent.type(concept, "Luz");
    await userEvent.click(view.getByRole("button", { name: texts.movements.form.expenseType }));
    view = within(await dialog());
    view.getByText(t.review.badge);
    expect(
      (view.getByRole("textbox", { name: texts.movements.form.concept }) as HTMLInputElement).value,
    ).toBe("Luz");
    await userEvent.click(view.getByRole("button", { name: form.type }));
    view = within(await dialog());
    await view.findByRole("group", { name: form.into("Casa") });
  });
});
