import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";
import { formatMoney } from "../movements/money";
import { currentMonth, monthLabel, monthRange, shiftMonth } from "../movements/rules";

const t = texts.budgets;
const month = currentMonth();
const past = shiftMonth(month, -1);
const clp = (amount: number) => formatMoney(amount, "CLP").replace(/\s/g, " ");
const ok = (body: unknown): Reply => ({ status: 200, body });
const many = (reply: Reply) => Array.from({ length: 4 }, () => reply);
const budgets = (of: string, family = "f1") => `/api/families/${family}/budgets?period=${of}`;
const items = (of: string, family = "f1") =>
  `/api/families/${family}/items?${new URLSearchParams(monthRange(of))}`;
const budget = (categoryId: string, amount: number) => ({
  id: `b-${categoryId}`,
  categoryId,
  period: month,
  limitAmount: { amount, currency: "CLP" },
});
const movement = (categoryId: string, amount: number) => ({
  id: categoryId,
  type: "EXPENSE",
  amount: { amount, currency: "CLP" },
  categoryId,
  title: categoryId,
  recordedBy: "u1",
  occurredOn: new Date().toISOString(),
  createdAt: new Date().toISOString(),
});
const category = (id: string, name: string, displayOrder: number) => ({
  id,
  type: "EXPENSE",
  name,
  status: "ACTIVE",
  displayOrder,
  tags: [],
});

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(at = "/presupuestos", routes: Record<string, Reply[]> = {}) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [
      ok([{ familyId: "f1", name: "Personal", role: "MEMBER", defaultCurrency: "CLP" }]),
    ],
    "/api/families/f1/categories?includeDeprecated=true": many(
      ok([category("c1", "Alimentación", 0), category("c2", "Ocio", 1)]),
    ),
    [budgets(month)]: many(ok([budget("c1", 100_000)])),
    [items(month)]: many(ok([movement("c1", 110_000), movement("c2", 30_000)])),
    [budgets(past)]: many(ok([])),
    [items(past)]: many(ok([])),
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  return { router: renderApp(session, at), api };
}

const rows = async (name: string) =>
  within(await screen.findByRole("list", { name })).getAllByRole("listitem");
const text = (element: Element) => (element.textContent ?? "").replace(/\s/g, " ");

describe("presupuestos del mes", () => {
  test("CA-01 muestra límite, gastado, restante, estado y progreso", async () => {
    await open();
    const [row] = await rows(t.list);
    expect(text(row as Element)).toContain("Alimentación");
    expect(text(row as Element)).toContain(t.detail(clp(110_000), clp(100_000)));
    expect(text(row as Element)).toContain(t.left(`-${clp(10_000)}`));
    expect(text(row as Element)).toContain(t.states.exceeded);
    const bar = screen.getByRole("progressbar", { name: t.progress("Alimentación") });
    expect(bar.getAttribute("value")).toBe("100000");
  });

  test("CA-07 y CA-12 resume el mes y separa lo que no tiene presupuesto", async () => {
    await open();
    const [free] = await rows(t.outside);
    expect(text(free as Element)).toContain("Ocio");
    expect(text(free as Element)).toContain(clp(30_000));
    const summary = screen.getByRole("region", { name: t.summary });
    expect(text(summary)).toContain(`${t.total}${clp(140_000)}`);
    expect(text(summary)).toContain(`${t.remaining}-${clp(10_000)}`);
  });

  test("CA-08 el mes va en la dirección y uno pasado sin presupuestos lo dice", async () => {
    const { router } = await open();
    await userEvent.click(await screen.findByRole("button", { name: texts.movements.previous }));
    await screen.findByText(t.nonePast);
    screen.getByRole("heading", { name: monthLabel(past) });
    expect(router.state.location.search).toBe(`?mes=${past}`);
  });

  test("CA-08 no pasa de 12 meses adelante", async () => {
    const last = shiftMonth(month, 12);
    await open(`/presupuestos?mes=${last}`, {
      [budgets(last)]: [ok([])],
      [items(last)]: [ok([])],
    });
    await screen.findByText(t.none);
    const next = screen.getByRole("button", { name: texts.movements.next });
    expect((next as HTMLButtonElement).disabled).toBe(true);
  });

  test("si no carga, ofrece reintentar", async () => {
    await open("/presupuestos", { [budgets(month)]: ["network", ok([budget("c1", 1)])] });
    await userEvent.click(await screen.findByRole("button", { name: texts.auth.retry }));
    expect(await rows(t.list)).toHaveLength(1);
  });
});
