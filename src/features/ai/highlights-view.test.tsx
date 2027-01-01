import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { texts } from "../../shared/i18n/es";
import { fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";
import { currentMonth } from "../movements/rules";

vi.mock("../proposals/Proposals", () => ({ Proposals: () => null }));

const t = texts.ai.highlights;
const ok = (body: unknown): Reply => ({ status: 200, body });
const many = (reply: Reply) => Array.from({ length: 4 }, () => reply);
const month = currentMonth();
const now = new Date();
// el día 1 entra siempre en la comparación
const onDay1 = (back: number) =>
  new Date(now.getFullYear(), now.getMonth() - back, 1, 12).toISOString();
const item = (id: string, back: number, amount: number) => ({
  id,
  type: "EXPENSE",
  amount: { amount, currency: "CLP" },
  categoryId: "c1",
  title: "Arriendo",
  recordedBy: "u1",
  occurredOn: onDay1(back),
  createdAt: onDay1(back),
});

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(current: unknown[], previous: unknown[] = [], failFirst = false) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [
      ok([{ familyId: "f1", name: "Personal", role: "OWNER", defaultCurrency: "CLP" }]),
    ],
    "/api/families/f1/ai-usage": many(ok({ limit: 30, remaining: 20, resetsAt: onDay1(0) })),
    "/api/families/f1/suggestions": many(ok([])),
    "/api/families/f1/categories?includeDeprecated=true": many(
      ok([
        { id: "c1", type: "EXPENSE", name: "Hogar", status: "ACTIVE", displayOrder: 0, tags: [] },
      ]),
    ),
    [`/api/families/f1/budgets?period=${month}`]: many(
      ok([
        {
          id: "b1",
          categoryId: "c1",
          period: month,
          limitAmount: { amount: 100_000, currency: "CLP" },
        },
      ]),
    ),
  });
  let fail = failFirst;
  const fetch = (path: string, init?: RequestInit) => {
    if (!path.startsWith("/api/families/f1/items?")) return api.fetch(path, init);
    const from = new Date(new URL(path, "http://x").searchParams.get("from") ?? "");
    const isCurrent = from.getMonth() === now.getMonth();
    if (fail && isCurrent) {
      fail = false;
      return Promise.reject(new TypeError("Failed to fetch"));
    }
    return Promise.resolve(new Response(JSON.stringify(isCurrent ? current : previous)));
  };
  const session = createSession({ fetch });
  await session.start();
  renderApp(session, "/ia");
}

const section = async () => within(await screen.findByRole("region", { name: t.title }));

describe("IA: lo destacado del mes", () => {
  test("presupuesto, totales con su comparación y mayor gasto con enlace", async () => {
    await open([item("i1", 0, 150_000)], [item("i0", 1, 100_000)]);
    const view = await section();
    const rows = (await view.findAllByRole("listitem")).map((row) => row.textContent);
    expect(rows[0]).toContain("«Hogar» superó su presupuesto");
    expect(rows[1]).toContain(t.expenses);
    expect(rows[1]).toContain(texts.dashboard.change("up", "50"));
    expect(rows.at(-1)).toContain(t.largest);
    expect(view.getByRole("link", { name: "Arriendo" }).getAttribute("href")).toBe(
      "/movimientos/i1",
    );
  });

  test("CA-04 sin movimientos en el mes se dice que no hay nada", async () => {
    await open([]);
    await (await section()).findByText(t.none);
  });

  test("si falla la carga se puede reintentar", async () => {
    await open([item("i1", 0, 10)], [], true);
    const view = await section();
    await userEvent.click(await view.findByRole("button", { name: texts.auth.retry }));
    await view.findByRole("link", { name: "Arriendo" });
  });
});
