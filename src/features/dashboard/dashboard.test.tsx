import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";
import { currentMonth, monthLabel, monthRange, shiftMonth } from "../movements/rules";

const t = texts.dashboard;
const month = currentMonth();
const previous = shiftMonth(month, -1);
const items = (of: string, family = "f1") =>
  `/api/families/${family}/items?${new URLSearchParams(monthRange(of))}`;
const ok = (body: unknown): Reply => ({ status: 200, body });
const many = (reply: Reply) => Array.from({ length: 6 }, () => reply);
const firstOf = (of: string) => {
  const [year, number] = of.split("-").map(Number) as [number, number];
  return new Date(year, number - 1, 1, 12).toISOString();
};
const movement = (
  id: string,
  type: "EXPENSE" | "INCOME",
  amount: number,
  of = month,
  categoryId = type === "EXPENSE" ? "c1" : "c2",
) => ({
  id,
  type,
  amount: { amount, currency: "CLP" },
  categoryId,
  title: id,
  recordedBy: "u1",
  occurredOn: firstOf(of),
  createdAt: firstOf(of),
});
const category = (id: string, type: string, name: string) => ({
  id,
  type,
  name,
  status: "ACTIVE",
  displayOrder: 0,
  tags: [],
});
const now = [movement("a", "EXPENSE", 1_120_450), movement("b", "INCOME", 1_850_000)];
const before = [movement("c", "EXPENSE", 1_000_000, previous)];

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(at = "/", routes: Record<string, Reply[]> = {}) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [
      ok([
        { familyId: "f1", name: "Personal", role: "OWNER", defaultCurrency: "CLP" },
        { familyId: "f2", name: "Casa", role: "OWNER", defaultCurrency: "CLP" },
      ]),
    ],
    [items(month)]: many(ok(now)),
    [items(previous)]: many(ok(before)),
    "/api/families/f1/categories?includeDeprecated=true": many(
      ok([category("c1", "EXPENSE", "Alimentación"), category("c2", "INCOME", "Sueldo")]),
    ),
    "/api/families/f1/payment-methods?includeDeprecated=true": many(
      ok([
        { id: "m1", name: "Efectivo", status: "ACTIVE" },
        { id: "m2", name: "Cheque", status: "DEPRECATED" },
      ]),
    ),
    [items(month, "f2")]: many(ok([])),
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  return { router: renderApp(session, at), api };
}

const totals = () => within(screen.getByRole("group", { name: t.totals }));
const button = (name: RegExp | string) => totals().getByRole("button", { name });
const chart = () => screen.getByRole("img", { name: new RegExp(t.chart) });

describe("«Inicio»", () => {
  test("CA-02 gastos, ingresos y disponible del mes, con gastos activo", async () => {
    await open();
    await screen.findByRole("group", { name: t.totals });
    expect(button(/Gastos.*\$1\.120\.450/).getAttribute("aria-pressed")).toBe("true");
    button(/Ingresos.*\$1\.850\.000/);
    totals().getByText("$729.550");
  });

  test("CA-04 CA-05 el gráfico, el porcentaje y la comparación siguen al tipo", async () => {
    const { router } = await open();
    await screen.findByRole("group", { name: t.totals });
    await waitFor(() => expect(chart().getAttribute("aria-label")).toContain("Alimentación"));
    screen.getByText(t.ofIncome("60,6"));
    screen.getByText(t.change("up", "12,0"));
    await userEvent.click(button(/Ingresos/));
    expect(router.state.location.search).toBe("?tipo=ingresos");
    expect(chart().getAttribute("aria-label")).toContain("Sueldo");
    screen.getByText(t.ofIncome("100"));
    // noviembre no tuvo ingresos: no hay con qué comparar
    expect(screen.queryByText(/mes anterior/)).toBeNull();
  });

  test("CA-03 CA-06 cambia de mes, no al futuro, y vuelve al actual", async () => {
    const old = shiftMonth(month, -2);
    const { router } = await open("/", {
      [items(previous)]: many(ok(before)),
      [items(old)]: many(ok([])),
    });
    await screen.findByRole("group", { name: t.totals });
    const next = screen.getByRole<HTMLButtonElement>("button", { name: texts.movements.next });
    expect(next.disabled).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: texts.movements.previous }));
    await screen.findByRole("heading", { name: new RegExp(monthLabel(previous), "i") });
    expect(router.state.location.search).toBe(`?mes=${previous}`);
    await screen.findByRole("group", { name: t.totals });
    button(/Gastos.*\$1\.000\.000/);
    await userEvent.click(screen.getByRole("button", { name: texts.movements.current }));
    expect(router.state.location.search).toBe("");
  });

  test("recargar conserva el mes y el tipo de la dirección", async () => {
    await open(`/?mes=${previous}&tipo=ingresos`, { [items(shiftMonth(month, -2))]: [ok([])] });
    await screen.findByRole("group", { name: t.totals });
    expect(button(/Ingresos/).getAttribute("aria-pressed")).toBe("true");
  });

  test("sin movimientos invita a registrar", async () => {
    await open("/", { [items(month)]: many(ok([])) });
    await screen.findByText(t.empty);
    expect(screen.queryByText(/de los ingresos/)).toBeNull();
  });

  test("si falla el mes permite reintentar; si falla el anterior, no compara", async () => {
    await open("/", { [items(month)]: ["network", ok(now)], [items(previous)]: many("network") });
    await userEvent.click(await screen.findByRole("button", { name: texts.auth.retry }));
    await screen.findByRole("group", { name: t.totals });
    expect(screen.queryByText(/mes anterior/)).toBeNull();
  });

  test("cambiar de familia muestra su mes en curso con gastos", async () => {
    const { router } = await open(`/?tipo=ingresos`);
    await screen.findByRole("group", { name: t.totals });
    await userEvent.click(screen.getByRole("button", { name: /Personal/ }));
    await userEvent.click(screen.getByRole("button", { name: /^Casa/ }));
    await waitFor(() => expect(router.state.location.search).toBe(""));
  });
});

describe("tarjetas de «Inicio»", () => {
  const section = (name: string) => within(screen.getByRole("region", { name: new RegExp(name) }));
  const categories = [
    category("c1", "EXPENSE", "Alimentación"),
    { ...category("c3", "EXPENSE", "Salud"), displayOrder: 1 },
    { ...category("c4", "EXPENSE", "Antigua"), status: "DEPRECATED", displayOrder: 2 },
    category("c2", "INCOME", "Sueldo"),
  ];
  const openCards = () =>
    open("/", {
      "/api/families/f1/categories?includeDeprecated=true": many(ok(categories)),
      [items(month)]: many(
        ok([
          ...now.map((one) => ({ ...one, paymentMethodId: "m1" })),
          movement("d", "EXPENSE", 500, month, "c4"),
        ]),
      ),
    });

  test("CA-07 activas también en cero y archivadas con monto, marcadas", async () => {
    await openCards();
    await screen.findByRole("region", { name: new RegExp(t.byCategory.EXPENSE) });
    screen.getByRole("heading", { name: `${t.byCategory.EXPENSE} (3)` });
    section(t.byCategory.EXPENSE).getByRole("button", { name: /Alimentación.*\$1\.120\.450/ });
    section(t.byCategory.EXPENSE).getByRole("button", { name: /Salud.*\$0/ });
    section(t.byCategory.EXPENSE).getByText(t.archived);
    expect(section(t.byCategory.EXPENSE).queryByRole("button", { name: /Antigua/ })).toBeNull();
  });

  test("CA-09 los medios suman el total y no se pueden tocar", async () => {
    await openCards();
    await screen.findByRole("region", { name: new RegExp(texts.sections.paymentMethods) });
    const methods = section(texts.sections.paymentMethods);
    await methods.findByText("Efectivo");
    methods.getByText("$1.120.450");
    methods.getByText(t.noMethod);
    methods.getByText("$500");
    expect(methods.queryByText("Cheque")).toBeNull();
    expect(methods.queryByRole("button")).toBeNull();
  });

  test("CA-08 desde una categoría se registra en ella", async () => {
    await openCards();
    await userEvent.click(await screen.findByRole("button", { name: /Salud/ }));
    const dialog = within(screen.getByRole("dialog"));
    const radio = await dialog.findByRole<HTMLInputElement>("radio", { name: "Salud" });
    expect(radio.checked).toBe(true);
    await userEvent.click(dialog.getByRole("button", { name: texts.auth.cancel }));
    // sin preguntar: la categoría de partida no cuenta como un cambio
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("CA-10 cada sección lleva a su gestión", async () => {
    const { router } = await openCards();
    await userEvent.click(await screen.findByRole("link", { name: t.manageCategories }));
    expect(router.state.location.pathname).toBe("/categorias");
  });
});
