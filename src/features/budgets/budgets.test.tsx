import { screen, waitFor, within } from "@testing-library/react";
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

describe("crear, cambiar y quitar", () => {
  const base = "/api/families/f1/budgets";
  const one = `${base}/b-c1`;
  const click = async (name: string) =>
    userEvent.click(await screen.findByRole("button", { name }));
  const type = async (value: string) => {
    const input = screen.getByRole("textbox", { name: t.amount });
    await userEvent.clear(input);
    await userEvent.type(input, value);
  };
  const sent = (api: Awaited<ReturnType<typeof open>>["api"], path: string) =>
    api.calls.filter((call) => call.path === path).map(({ body }) => body);

  test("CA-02 crea uno para una categoría sin presupuesto", async () => {
    const { api } = await open("/presupuestos", {
      [base]: [{ status: 201, body: budget("c2", 50_000) }],
    });
    await click(t.create);
    const select = screen.getByRole("combobox", { name: t.category });
    expect(within(select).queryByRole("option", { name: "Alimentación" })).toBeNull();
    await userEvent.selectOptions(select, "c2");
    await click(texts.profile.save);
    await screen.findByText(t.amountError);
    await type("50+000");
    await click(texts.profile.save);
    await screen.findByText(t.saved);
    expect(sent(api, base)).toEqual([{ categoryId: "c2", period: month, amount: 50_000 }]);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("CA-03 cambia el monto", async () => {
    const { api } = await open("/presupuestos", { [one]: [ok(budget("c1", 120_000))] });
    await click(t.changeOf("Alimentación"));
    await type("120000");
    await click(texts.profile.save);
    await screen.findByText(t.saved);
    expect(sent(api, one)).toEqual([{ amount: 120_000 }]);
  });

  test("CA-05 quita confirmando", async () => {
    const { api } = await open("/presupuestos", { [one]: [{ status: 204 }] });
    await click(t.removeOf("Alimentación"));
    screen.getByText(t.removeMessage("Alimentación"));
    await click(t.remove);
    await screen.findByText(t.removed);
    expect(sent(api, one)).toHaveLength(1);
  });

  test("si ya había uno, lo dice y vuelve a pedir", async () => {
    const { api } = await open("/presupuestos", {
      [base]: [{ status: 409, body: { error: "BUDGETING.DUPLICATE_BUDGET" } }],
    });
    await click(t.create);
    await userEvent.selectOptions(screen.getByRole("combobox", { name: t.category }), "c2");
    await type("100");
    await click(texts.profile.save);
    await screen.findByText(t.duplicate);
    await waitFor(() => expect(sent(api, budgets(month))).toHaveLength(2));
  });

  test("sin conexión conserva lo escrito", async () => {
    await open("/presupuestos", { [one]: ["network"] });
    await click(t.changeOf("Alimentación"));
    await type("1");
    await click(texts.profile.save);
    await screen.findByText(texts.auth.errors.offline);
    const input = screen.getByRole("textbox", { name: t.amount }) as HTMLInputElement;
    expect(input.value).toBe("1");
  });

  test("CA-11 un mes pasado no ofrece cambios", async () => {
    await open(`/presupuestos?mes=${past}`, { [budgets(past)]: [ok([budget("c1", 1)])] });
    await rows(t.list);
    expect(screen.queryByRole("button", { name: t.create })).toBeNull();
    expect(screen.queryByRole("button", { name: t.changeOf("Alimentación") })).toBeNull();
    expect(screen.queryByRole("button", { name: t.removeOf("Alimentación") })).toBeNull();
  });
});

describe("copiar el mes anterior", () => {
  const next = shiftMonth(month, 1);
  const path = "/api/families/f1/budgets/copy-previous";
  const at = `/presupuestos?mes=${next}`;
  // el mes siguiente está vacío y el actual tiene un presupuesto
  const empty = (routes: Record<string, Reply[]> = {}) => ({
    [budgets(next)]: many(ok([])),
    [items(next)]: many(ok([])),
    ...routes,
  });
  const copy = async () => userEvent.click(await screen.findByRole("button", { name: t.copy }));
  const copied = (omittedArchivedCount: number): Reply => ({
    status: 201,
    body: { period: next, budgets: [], omittedArchivedCount },
  });

  test("CA-04 copia y avisa de las archivadas omitidas", async () => {
    const { api } = await open(at, empty({ [path]: [copied(2)] }));
    await copy();
    await screen.findByText(t.copied(2));
    expect(api.calls.find((call) => call.path === path)?.body).toEqual({ period: next });
    await waitFor(() =>
      expect(api.calls.filter((call) => call.path === budgets(next))).toHaveLength(2),
    );
  });

  test("CA-04 no se ofrece si el anterior está vacío", async () => {
    const { api } = await open(`/presupuestos?mes=${month}`, {
      [budgets(month)]: [ok([])],
    });
    await screen.findByText(t.none);
    await waitFor(() => expect(api.calls.some((call) => call.path === budgets(past))).toBe(true));
    expect(screen.queryByRole("button", { name: t.copy })).toBeNull();
  });

  test("CA-04 no se ofrece si el mes ya tiene presupuestos", async () => {
    await open();
    await rows(t.list);
    expect(screen.queryByRole("button", { name: t.copy })).toBeNull();
  });

  test("con otra moneda no copia y lo dice", async () => {
    await open(
      at,
      empty({ [path]: [{ status: 400, body: { error: "SHARED.CURRENCY_MISMATCH" } }] }),
    );
    await copy();
    await screen.findByText(t.copyCurrency);
  });

  test("sin conexión lo dice y se puede repetir", async () => {
    await open(at, empty({ [path]: ["network", copied(0)] }));
    await copy();
    await screen.findByText(texts.auth.errors.offline);
    await copy();
    await screen.findByText(t.copied(0));
  });
});
