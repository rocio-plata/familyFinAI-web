import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";

vi.mock("../ai/MonthHighlights", () => ({ MonthHighlights: () => null }));

const t = texts.proposals;
const p = t.plan;
const ok = (body: unknown): Reply => ({ status: 200, body });
const many = (reply: Reply) => Array.from({ length: 6 }, () => reply);
const month = "diciembre de 2026";

const expense = (ago: number, categoryId: string, amount: number) => ({
  id: `${categoryId}-${ago}`,
  type: "EXPENSE",
  amount: { amount, currency: "CLP" },
  categoryId,
  title: `Compra ${ago} ${categoryId}`,
  recordedBy: "u1",
  occurredOn: new Date(2026, 11 - ago, 1, 12).toISOString(),
  createdAt: new Date(2026, 11 - ago, 1, 12).toISOString(),
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 12, 10));
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => vi.useRealTimers());

/** `replies`: qué responde el backend a cada alta, en orden; después, que sí. */
async function open(replies: Reply[] = []) {
  const category = (id: string, name: string, displayOrder: number) => ({
    id,
    type: "EXPENSE",
    name,
    status: "ACTIVE",
    displayOrder,
    tags: [],
  });
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [
      ok([{ familyId: "f1", name: "Personal", role: "OWNER", defaultCurrency: "CLP" }]),
    ],
    "/api/families/f1/ai-usage": many(
      ok({ limit: 30, remaining: 20, resetsAt: "2026-12-13T00:00:00Z" }),
    ),
    "/api/families/f1/suggestions": many(ok([])),
    "/api/families/f1/categories?includeDeprecated=true": many(
      ok([category("c1", "Comida", 0), category("c2", "Casa", 1)]),
    ),
    "/api/families/f1/budgets?period=2027-01": many(ok([])),
  });
  const sent: Record<string, unknown>[] = [];
  const created: unknown[] = [];
  const fetch = async (path: string, init?: RequestInit) => {
    if (path.startsWith("/api/families/f1/items?")) {
      const from = new Date(new URL(path, "http://x").searchParams.get("from") ?? "");
      const ago = (2026 - from.getFullYear()) * 12 + 11 - from.getMonth();
      const items = ago === 0 ? [] : [expense(ago, "c1", 300_000), expense(ago, "c2", 50_000)];
      return new Response(JSON.stringify(items));
    }
    if (path === "/api/families/f1/budgets?period=2026-12") {
      return new Response(JSON.stringify(created));
    }
    if (path === "/api/families/f1/budgets") {
      const body = JSON.parse(String(init?.body));
      sent.push(body);
      const reply = replies.shift();
      if (reply === "network") throw new TypeError("Failed to fetch");
      if (reply && reply !== "pending") {
        return new Response(JSON.stringify(reply.body), { status: reply.status });
      }
      created.push({ id: `b${sent.length}`, ...body });
      return new Response("{}", { status: 201 });
    }
    return api.fetch(path, init);
  };
  const session = createSession({ fetch });
  await session.start();
  renderApp(session, "/ia");
  const section = within(await screen.findByRole("region", { name: t.title }));
  await userEvent.click(await section.findByRole("button", { name: p.reviewOf(month) }));
  const dialog = within(await screen.findByRole("dialog"));
  const press = (name: string) => userEvent.click(dialog.getByRole("button", { name }));
  const limit = (name: string) => dialog.getByLabelText(p.limitOf(name)) as HTMLInputElement;
  return { sent, section, dialog, press, limit };
}

describe("IA: presupuestos propuestos", () => {
  test("CA-04 crea solo los marcados con los límites mostrados", async () => {
    const { sent, section, dialog, press, limit } = await open();
    expect(limit("Comida").value).toBe("300000");
    await userEvent.clear(limit("Comida"));
    await userEvent.type(limit("Comida"), "280000");
    await userEvent.click(dialog.getByRole("checkbox", { name: "Casa" }));

    await press(p.create);

    await section.findByText(t.none);
    expect(sent).toEqual([{ categoryId: "c1", period: "2026-12", amount: 280_000 }]);
    expect(screen.getByText(p.created(1, 0))).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("CA-05 uno que ya existía se omite, se informa y se crean los demás", async () => {
    const { sent, press } = await open([failure(409, "BUDGETING.DUPLICATE_BUDGET")]);

    await press(p.create);

    await screen.findByText(p.created(1, 1));
    expect(sent).toHaveLength(2);
  });

  test("si uno falla se dice cuál y reintentar solo intenta ese", async () => {
    const { sent, dialog, press } = await open([
      ok({}),
      failure(500, "HTTP.INTERNAL_SERVER_ERROR"),
    ]);

    await press(p.create);

    expect((await dialog.findByRole("alert")).textContent).toContain(p.failed("Casa"));
    await press(texts.auth.retry);
    await screen.findByText(p.created(2, 0));
    expect(sent.map((one) => one.categoryId)).toEqual(["c1", "c2", "c2"]);
  });

  test("sin conexión se detiene y no se crea nada más", async () => {
    const { sent, dialog, press } = await open(["network"]);

    await press(p.create);

    expect((await dialog.findByRole("alert")).textContent).toContain(texts.auth.errors.offline);
    expect(sent).toHaveLength(1);
  });

  test("un límite vacío o sin nada marcado no envía nada", async () => {
    const { sent, dialog, press, limit } = await open();
    await userEvent.clear(limit("Comida"));
    await press(p.create);
    expect(dialog.getByText(texts.budgets.amountError)).toBeTruthy();

    for (const name of ["Comida", "Casa"]) {
      await userEvent.click(dialog.getByRole("checkbox", { name }));
    }
    await press(p.create);
    expect(dialog.getByRole("alert").textContent).toBe(p.nothing);
    expect(sent).toEqual([]);
  });

  test("cerrar con cambios pide confirmar", async () => {
    const { dialog, press, limit } = await open();
    await userEvent.type(limit("Casa"), "0");

    await press(texts.auth.cancel);

    expect(dialog.getByRole("heading", { name: texts.profile.discardTitle })).toBeTruthy();
  });
});
