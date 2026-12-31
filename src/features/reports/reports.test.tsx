import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";
import { formatMoney } from "../movements/money";
import { currentMonth, monthRange, shiftMonth } from "../movements/rules";

const t = texts.reports;
const month = currentMonth();
const past = shiftMonth(month, -1);
const clp = (amount: number) => formatMoney(amount, "CLP").replace(/\s/g, " ");
const ok = (body: unknown): Reply => ({ status: 200, body });
const many = (reply: Reply) => Array.from({ length: 4 }, () => reply);
const items = (of: string) => `/api/families/f1/items?${new URLSearchParams(monthRange(of))}`;
const movement = (categoryId: string, amount: number, type = "EXPENSE") => ({
  id: `${categoryId}-${amount}`,
  type,
  amount: { amount, currency: "CLP" },
  categoryId,
  title: categoryId,
  recordedBy: "u1",
  occurredOn: new Date().toISOString(),
  createdAt: new Date().toISOString(),
});
const category = (id: string, type: string, name: string) => ({
  id,
  type,
  name,
  status: "ACTIVE",
  displayOrder: 0,
  tags: [],
});

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(at = "/reportes", routes: Record<string, Reply[]> = {}) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [
      ok([{ familyId: "f1", name: "Personal", role: "MEMBER", defaultCurrency: "CLP" }]),
    ],
    "/api/families/f1/categories?includeDeprecated=true": many(
      ok([
        category("c1", "EXPENSE", "Alimentación"),
        category("c2", "EXPENSE", "Ocio"),
        category("c3", "INCOME", "Sueldo"),
      ]),
    ),
    "/api/families/f1/payment-methods?includeDeprecated=true": many(
      ok([{ id: "m1", name: "Efectivo", status: "ACTIVE" }]),
    ),
    [items(month)]: many(
      ok([movement("c1", 750), movement("c2", 250), movement("c3", 2000, "INCOME")]),
    ),
    [items(past)]: many(ok([])),
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  return { router: renderApp(session, at), api };
}

const text = (element: Element) => (element.textContent ?? "").replace(/\s/g, " ");
const rows = async () =>
  within(await screen.findByRole("table"))
    .getAllByRole("row")
    .slice(1)
    .map(text);
const click = async (name: string) => userEvent.click(await screen.findByRole("button", { name }));

describe("reporte del mes", () => {
  test("CA-01 muestra los gastos por categoría con total y porcentaje", async () => {
    await open();
    expect(await rows()).toEqual([`Alimentación${clp(750)}75,0 %`, `Ocio${clp(250)}25,0 %`]);
    expect(text(screen.getByRole("status", { name: t.total }))).toContain(clp(1000));
  });

  test("CA-01 y CA-03 cambia de tipo y de agrupación, y queda en la dirección", async () => {
    const { router } = await open();
    await click(t.types.INCOME);
    expect(await rows()).toEqual([`Sueldo${clp(2000)}100,0 %`]);
    await click(t.groupings.method);
    expect(await rows()).toEqual([`${t.noMethod}${clp(2000)}100,0 %`]);
    expect(router.state.location.search).toBe("?tipo=ingresos&agrupar=medio");
  });

  test("CA-02 un mes sin movimientos lo dice y no se pasa del actual", async () => {
    await open();
    const next = await screen.findByRole("button", { name: texts.movements.next });
    expect((next as HTMLButtonElement).disabled).toBe(true);
    await click(texts.movements.previous);
    await screen.findByText(t.none.EXPENSE);
    expect(text(screen.getByRole("status", { name: t.total }))).toContain(clp(0));
  });

  test("si no carga, ofrece reintentar", async () => {
    await open("/reportes", { [items(month)]: ["network", ok([movement("c1", 5)])] });
    await click(texts.auth.retry);
    expect(await rows()).toHaveLength(1);
  });
});

describe("filtros", () => {
  const check = async (group: string, name: string) =>
    userEvent.click(
      within(await screen.findByRole("group", { name: group })).getByRole("checkbox", { name }),
    );

  test("CA-04 acota total y grupos, lo muestra y se puede quitar", async () => {
    const { router } = await open();
    await check(t.filters.categories, "Ocio");
    expect(await rows()).toEqual([`Ocio${clp(250)}100,0 %`]);
    expect(router.state.location.search).toBe("?categoria=c2");
    await click(t.removeFilter("Ocio"));
    expect(await rows()).toHaveLength(2);
  });

  test("CA-04 sin coincidencias lo dice y ofrece quitarlos", async () => {
    await open("/reportes?categoria=c1&medio=m1");
    await screen.findByText(t.filteredOut);
    await click(t.clear);
    expect(await rows()).toHaveLength(2);
  });

  test("al cambiar de tipo conserva solo el medio de pago; lo que no existe se ignora", async () => {
    const { router } = await open("/reportes?categoria=c1&categoria=nada&medio=ninguno");
    expect(await rows()).toHaveLength(1);
    await click(t.types.INCOME);
    expect(router.state.location.search).toBe("?medio=ninguno&tipo=ingresos");
  });
});
