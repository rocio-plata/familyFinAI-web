import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";

vi.mock("../ai/MonthHighlights", () => ({ MonthHighlights: () => null }));

const t = texts.proposals;
const m = t.move;
const ok = (body: unknown): Reply => ({ status: 200, body });
const many = (reply: Reply) => Array.from({ length: 8 }, () => reply);

const uber = (id: string, categoryId: string, day: number) => ({
  id,
  type: "EXPENSE",
  amount: { amount: 5000, currency: "CLP" },
  categoryId,
  title: "Uber",
  recordedBy: "u1",
  occurredOn: new Date(2026, 11, day, 12).toISOString(),
  createdAt: new Date(2026, 11, day, 12).toISOString(),
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 12, 10));
  sessionStorage.clear();
  localStorage.clear();
});
afterEach(() => vi.useRealTimers());

/** `replies`: qué responde el backend a cada cambio, en orden; después, que sí. */
async function open(replies: Reply[] = []) {
  const category = (id: string, name: string) => ({
    id,
    type: "EXPENSE",
    name,
    status: "ACTIVE",
    displayOrder: 0,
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
      ok([category("c1", "Transporte"), category("c2", "Otros")]),
    ),
    "/api/families/f1/budgets?period=2026-12": many(ok([{ id: "b1" }])),
    "/api/families/f1/budgets?period=2027-01": many(ok([])),
  });
  const items = [
    ...Array.from({ length: 9 }, (_, index) => uber(`t${index}`, "c1", index + 1)),
    uber("o1", "c2", 10),
    uber("o2", "c2", 11),
    uber("o3", "c2", 12),
  ];
  const sent: [string, unknown][] = [];
  const fetch = async (path: string, init?: RequestInit) => {
    if (path.startsWith("/api/families/f1/items?")) {
      const from = new Date(new URL(path, "http://x").searchParams.get("from") ?? "");
      return new Response(JSON.stringify(from.getMonth() === 11 ? items : []));
    }
    const id = path.match(/items\/(\w+)\/category$/)?.[1];
    if (id) {
      sent.push([id, JSON.parse(String(init?.body))]);
      const reply = replies.shift();
      if (reply === "network") throw new TypeError("Failed to fetch");
      if (reply && reply !== "pending") {
        return new Response(JSON.stringify(reply.body), { status: reply.status });
      }
      const item = items.find((one) => one.id === id);
      if (item) item.categoryId = "c1";
      return new Response("{}");
    }
    return api.fetch(path, init);
  };
  const session = createSession({ fetch });
  await session.start();
  renderApp(session, "/ia");
  const section = within(await screen.findByRole("region", { name: t.title }));
  await userEvent.click(await section.findByRole("button", { name: m.moveOf("Uber") }));
  const dialog = within(await screen.findByRole("dialog"));
  const press = (name: string) => userEvent.click(dialog.getByRole("button", { name }));
  return { sent, section, dialog, press };
}

describe("IA: ordenar categorías", () => {
  test("CA-06 mueve los marcados a la categoría habitual", async () => {
    const { sent, section, dialog, press } = await open();
    expect(dialog.getAllByRole("checkbox")).toHaveLength(3);

    await press(m.move);

    await section.findByText(t.none);
    expect(sent).toEqual(
      ["o3", "o2", "o1"].map((id) => [id, { newCategoryId: "c1", newTagId: null }]),
    );
    expect(screen.getByText(m.moved(3, 0))).toBeTruthy();
  });

  test("uno que ya no existe se informa y se mueven los demás", async () => {
    const { sent, press } = await open([
      failure(404, "FINANCIAL_TRACKING.FINANCIAL_ITEM_NOT_FOUND"),
    ]);

    await press(m.move);

    await screen.findByText(m.moved(2, 1));
    expect(sent).toHaveLength(3);
  });

  test("si uno falla, reintentar solo intenta ese", async () => {
    const { sent, dialog, press } = await open([
      ok({}),
      failure(500, "HTTP.INTERNAL_SERVER_ERROR"),
    ]);

    await press(m.move);

    expect((await dialog.findByRole("alert")).textContent).toBe(m.failed(1));
    await press(texts.auth.retry);
    await screen.findByText(m.moved(3, 0));
    expect(sent.map(([id]) => id)).toEqual(["o3", "o2", "o1", "o2"]);
  });

  test("con la categoría de destino archivada se detiene todo", async () => {
    const { sent, dialog, press } = await open([
      failure(422, "FINANCIAL_TRACKING.CATEGORY_NOT_ACTIVE"),
    ]);

    await press(m.move);

    expect((await dialog.findByRole("alert")).textContent).toBe(m.targetGone);
    expect(sent).toHaveLength(1);
  });

  test("sin conexión se detiene y sin nada marcado no envía", async () => {
    const { sent, dialog, press } = await open(["network"]);
    for (const box of dialog.getAllByRole("checkbox")) await userEvent.click(box);
    await press(m.move);
    expect(dialog.getByRole("alert").textContent).toBe(m.nothing);

    for (const box of dialog.getAllByRole("checkbox")) await userEvent.click(box);
    await press(m.move);

    expect((await dialog.findByText(texts.auth.errors.offline)).textContent).toBeTruthy();
    expect(sent).toHaveLength(1);
  });
});
