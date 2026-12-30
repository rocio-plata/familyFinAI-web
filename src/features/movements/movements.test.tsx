import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";
import { currentMonth, monthLabel, monthRange } from "./rules";

const t = texts.movements;
const family = { familyId: "f1", name: "Familia Uno", role: "OWNER", defaultCurrency: "CLP" };
const ok = (body: unknown): Reply => ({ status: 200, body });
const items = (month: string) => `/api/families/f1/items?${new URLSearchParams(monthRange(month))}`;
const categories = [
  {
    id: "c1",
    type: "EXPENSE",
    name: "Alimentación",
    status: "ACTIVE",
    displayOrder: 0,
    tags: [{ id: "t1", name: "Supermercado", status: "DEPRECATED", displayOrder: 0 }],
  },
  { id: "c2", type: "INCOME", name: "Sueldo", status: "ACTIVE", displayOrder: 1, tags: [] },
];
const members = [
  { userId: "u1", role: "OWNER", displayName: "Ana" },
  { userId: "u2", role: "MEMBER", displayName: "Beto" },
];
const movement = (title: string, over: Record<string, unknown> = {}) => ({
  id: title,
  type: "EXPENSE",
  amount: { amount: 1000, currency: "CLP" },
  categoryId: "c1",
  tagId: null,
  title,
  recordedBy: "u1",
  occurredOn: "2026-10-05T12:00:00.000Z",
  createdAt: "2026-10-05T12:00:00.000Z",
  ...over,
});
const october = [
  movement("Pan", { tagId: "t1", createdAt: "2026-10-05T13:00:00.000Z" }),
  movement("Pago", {
    type: "INCOME",
    categoryId: "c2",
    amount: { amount: 500000, currency: "CLP" },
    recordedBy: "u2",
  }),
  movement("Luz", {
    amount: { amount: 20000, currency: "CLP" },
    recordedBy: "u9",
    occurredOn: "2026-10-02T12:00:00.000Z",
  }),
];

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(
  at = "/movimientos?mes=2026-10",
  routes: Record<string, Reply[]> = {},
  month = "2026-10",
) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [ok([family])],
    "/api/families/f1/categories?includeDeprecated=true": [ok(categories), ok(categories)],
    "/api/families/f1/members": [ok(members), ok(members)],
    [items(month)]: [ok(october)],
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  return { router: renderApp(session, at), api };
}

const plain = (node: Element | null) => node?.textContent?.replace(/\s/g, "") ?? "";
const rows = () => screen.getAllByRole("listitem").filter((row) => row.closest("section"));
const titles = () => rows().map((row) => row.querySelector("strong")?.textContent);
const summary = () => plain(screen.getByRole("group", { name: t.summary }));
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));

describe("lista de movimientos", () => {
  test("CA-01 sin indicar mes se ve el actual y no se puede pasar al futuro", async () => {
    const month = currentMonth();
    await open("/movimientos", { [items(month)]: [ok([])] }, month);
    await screen.findByText(t.empty);
    screen.getByRole("heading", { level: 2, name: monthLabel(month) });
    expect(screen.getByRole<HTMLButtonElement>("button", { name: t.next }).disabled).toBe(true);
  });

  test("CA-01 cambia de mes, se refleja en la dirección y se vuelve al actual", async () => {
    const current = currentMonth();
    const { router } = await open("/movimientos?mes=2026-10", {
      [items("2026-09")]: [ok([movement("Agua")])],
      [items(current)]: [ok([])],
    });
    await screen.findByText("Pan");
    await press(t.previous);
    await screen.findByText("Agua");
    expect(screen.queryByText("Pan")).toBeNull();
    expect(router.state.location.search).toBe("?mes=2026-09");
    await press(t.current);
    await screen.findByText(t.empty);
    expect(router.state.location.search).toBe("");
  });

  test("CA-02 por día, con categoría, etiqueta, persona y monto", async () => {
    await open();
    await screen.findByText("Pan");
    expect(titles()).toEqual(["Pan", "Pago", "Luz"]);
    const [pan, pago, luz] = rows().map((row) => row.textContent);
    expect(pan).toContain("Alimentación · Supermercado");
    expect(pan).toContain(t.you);
    expect(pago).toContain("Beto");
    expect(luz).toContain(t.formerMember);
    expect(plain(rows()[0] ?? null)).toContain("-$1.000");
    expect(plain(rows()[1] ?? null)).toContain("+$500.000");
  });

  test("CA-03 resumen del mes y subtotal de cada día", async () => {
    await open();
    await screen.findByText("Pan");
    expect(summary()).toContain("$479.000");
    expect(summary()).toContain("$500.000");
    expect(summary()).toContain("$21.000");
    const days = screen.getAllByRole("heading", { level: 3 });
    expect(days.map((day) => plain(day.parentElement))).toEqual(
      ["+$499.000", "-$20.000"].map((subtotal) => expect.stringContaining(subtotal)),
    );
  });

  test("CA-04 filtra por tipo sin cambiar el resumen y conserva el filtro", async () => {
    const { router } = await open("/movimientos?mes=2026-10", {
      [items("2026-09")]: [ok([movement("Agua")])],
    });
    await screen.findByText("Pan");
    await press(t.incomes);
    expect(titles()).toEqual(["Pago"]);
    expect(summary()).toContain("$479.000");
    await press(t.previous);
    await screen.findByText(t.noIncomes);
    expect(router.state.location.search).toBe("?mes=2026-09&tipo=ingresos");
  });

  test("sin la lista de miembros se muestra el resto", async () => {
    await open("/movimientos?mes=2026-10", {
      "/api/families/f1/members": [failure(500, "X")],
    });
    await screen.findByText("Pan");
    await waitFor(() => expect(screen.queryByText(t.loading)).toBeNull());
    expect(within(rows()[2] as HTMLElement).queryByText(t.formerMember)).toBeNull();
  });

  test("si falla ofrece reintentar", async () => {
    await open("/movimientos?mes=2026-10", {
      [items("2026-10")]: [failure(500, "X"), ok(october)],
    });
    await screen.findByText(t.loadError);
    await press(texts.auth.retry);
    await screen.findByText("Pan");
  });
});

describe("alta de un movimiento", () => {
  const f = texts.movements.form;
  const METHODS = "/api/families/f1/payment-methods?includeDeprecated=true";
  const POST = "/api/families/f1/items";
  const methods = [
    { id: "m1", name: "Efectivo", status: "ACTIVE" },
    { id: "m2", name: "Banco", status: "ACTIVE" },
    { id: "m3", name: "Cheque", status: "DEPRECATED" },
  ];
  const month = currentMonth();
  const created = movement("Feria", { occurredOn: new Date().toISOString() });

  async function openForm(routes: Record<string, Reply[]> = {}, at = "/movimientos") {
    const result = await open(
      at,
      {
        [items(month)]: [ok([]), ok([created]), ok([created])],
        [METHODS]: [ok(methods), ok(methods), ok(methods)],
        "/api/families/f1/categories?includeDeprecated=true": Array.from({ length: 4 }, () =>
          ok(categories),
        ),
        [POST]: [{ status: 201, body: created }],
        ...routes,
      },
      month,
    );
    await userEvent.click(await screen.findByRole("button", { name: f.create }));
    await dialog().findByRole("option", { name: "Banco" });
    await dialog().findByRole("radio", { name: "Alimentación" });
    return result;
  }
  const dialog = () => within(screen.getByRole("dialog"));
  const field = (name: string) => dialog().getByRole<HTMLInputElement>("textbox", { name });
  const type = (name: string, text: string) => userEvent.type(field(name), text);
  const click = (name: string) => userEvent.click(dialog().getByRole("button", { name }));
  const pick = (name: string) => userEvent.click(dialog().getByRole("radio", { name }));
  const select = (name: string, option: string) =>
    userEvent.selectOptions(dialog().getByRole("combobox", { name }), option);
  const posts = (api: ReturnType<typeof fakeApi>) => api.calls.filter((call) => call.path === POST);
  async function fill() {
    await type(f.amount, "1500+2300-200");
    await type(f.concept, " Feria ");
    await pick("Alimentación");
    await select(f.method, "Banco");
  }

  test("CA-05 y CA-09 registra con las sumas resueltas y aparece en el mes", async () => {
    const { api } = await openForm();
    await type(f.amount, "1500+2300-200");
    dialog().getByText(/= \$\s?3\.600/);
    await userEvent.click(field(f.concept));
    expect(field(f.amount).value).toBe("3600");
    await type(f.concept, " Feria ");
    await pick("Alimentación");
    await select(f.method, "Banco");
    await click(texts.profile.save);

    await screen.findByText("Feria");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(posts(api)[0]?.body).toEqual({
      amount: 3600,
      currency: "CLP",
      categoryId: "c1",
      paymentMethodId: "m2",
      title: "Feria",
      occurredOn: expect.any(String),
    });
  });

  test("CA-06 solo ofrece lo activo del tipo, y cambiar de tipo quita la categoría", async () => {
    await openForm();
    expect(dialog().queryByRole("radio", { name: "Sueldo" })).toBeNull();
    await pick("Alimentación");
    // su única etiqueta está archivada
    expect(dialog().queryByRole("combobox", { name: f.tag })).toBeNull();
    expect(dialog().queryByRole("option", { name: "Cheque" })).toBeNull();
    await click(f.incomeType);
    expect(dialog().getByRole<HTMLInputElement>("radio", { name: "Sueldo" }).checked).toBe(false);
  });

  test("CA-07 no admite una fecha futura", async () => {
    const { api } = await openForm();
    await fill();
    const date = dialog().getByLabelText<HTMLInputElement>(f.date);
    expect(date.max).toBe(date.value);
    fireEvent.change(date, { target: { value: "2099-01-01" } });
    await click(texts.profile.save);
    dialog().getByText(f.futureDate);
    expect(posts(api)).toEqual([]);
  });

  test("faltan datos y se dice junto a cada campo", async () => {
    const { api } = await openForm();
    await click(texts.profile.save);
    for (const message of [f.amountRequired, f.conceptRequired, f.categoryRequired]) {
      dialog().getByText(message);
    }
    dialog().getByText(f.methodRequired);
    expect(posts(api)).toEqual([]);
  });

  test("CA-08 propone el último medio usado", async () => {
    await openForm();
    expect(dialog().getByRole<HTMLSelectElement>("combobox", { name: f.method }).value).toBe("");
    await fill();
    await click(texts.profile.save);
    await screen.findByText("Feria");
    await userEvent.click(screen.getByRole("button", { name: f.create }));
    await waitFor(() =>
      expect(dialog().getByRole<HTMLSelectElement>("combobox", { name: f.method }).value).toBe(
        "m2",
      ),
    );
  });

  test("si falla la red y sí se guardó, reintentar no duplica", async () => {
    const saved = movement("Feria", {
      amount: { amount: 3600, currency: "CLP" },
      paymentMethodId: "m2",
      occurredOn: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });
    const { api } = await openForm({
      [items(month)]: [ok([]), ok([saved]), ok([saved])],
      [POST]: ["network"],
    });
    await fill();
    await click(texts.profile.save);
    await dialog().findByText(texts.auth.errors.offline);
    await click(texts.profile.save);

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(posts(api)).toHaveLength(1);
  });

  test("un rechazo del backend se muestra en su campo", async () => {
    await openForm({
      [POST]: [failure(400, "FINANCIAL_TRACKING.CATEGORY_NOT_ACTIVE")],
    });
    await fill();
    await click(texts.profile.save);
    await dialog().findByText(f.categoryGone);
  });

  test("se puede registrar desde Inicio", async () => {
    await openForm({}, "/");
    await fill();
    await click(texts.profile.save);
    await screen.findByText(f.saved);
  });
});

describe("detalle, edición y eliminación", () => {
  const d = texts.movements.detail;
  const f = texts.movements.form;
  const ITEM = "/api/families/f1/items/Pan";
  const METHODS = "/api/families/f1/payment-methods?includeDeprecated=true";
  const methods = [
    { id: "m1", name: "Efectivo", status: "ACTIVE" },
    { id: "m3", name: "Cheque", status: "DEPRECATED" },
  ];
  // categoría archivada, etiqueta archivada y medio archivado
  const pan = movement("Pan", {
    categoryId: "c3",
    tagId: "t3",
    paymentMethodId: "m3",
    note: "del barrio",
  });
  const own = [
    ...categories,
    {
      id: "c3",
      type: "EXPENSE",
      name: "Antigua",
      status: "DEPRECATED",
      displayOrder: 2,
      tags: [{ id: "t3", name: "Vieja", status: "DEPRECATED", displayOrder: 0 }],
    },
  ];
  const many = (reply: Reply) => Array.from({ length: 6 }, () => reply);
  const done: Reply = { status: 204, body: undefined };

  async function openDetail(routes: Record<string, Reply[]> = {}) {
    const result = await open("/movimientos/Pan?mes=2026-10", {
      [items("2026-10")]: many(ok([pan])),
      [ITEM]: many(ok(pan)),
      [METHODS]: many(ok(methods)),
      "/api/families/f1/categories?includeDeprecated=true": many(ok(own)),
      "/api/families/f1/members": many(ok(members)),
      ...routes,
    });
    await screen.findByRole("region", { name: d.label });
    await detail().findByText("del barrio");
    await detail().findByText("Cheque");
    return result;
  }
  const detail = () => within(screen.getByRole("region", { name: d.label }));
  const dialog = () => within(screen.getByRole("dialog"));
  const click = (scope: ReturnType<typeof within>, name: string) =>
    userEvent.click(scope.getByRole("button", { name }));
  const bodies = (api: ReturnType<typeof fakeApi>, path: string) =>
    api.calls.filter((call) => call.path === path && call.body).map((call) => call.body);
  async function edit() {
    await click(detail(), d.edit);
    await dialog().findByRole("radio", { name: "Antigua" });
    await dialog().findByRole("option", { name: "Cheque" });
  }
  const rename = async (title: string) => {
    const field = dialog().getByRole("textbox", { name: f.concept });
    await userEvent.clear(field);
    await userEvent.type(field, title);
  };

  test("CA-10 al tocar una fila se ve todo y quién lo registró, y se puede volver", async () => {
    const { router } = await open("/movimientos?mes=2026-10", {
      [ITEM]: [ok(october[0])],
      [METHODS]: [ok(methods)],
    });
    await userEvent.click(await screen.findByRole("link", { name: /Pan/ }));
    expect(router.state.location.pathname).toBe("/movimientos/Pan");
    detail().getByRole("heading", { name: "Pan" });
    await detail().findByText("Alimentación · Supermercado");
    detail().getByText(`${t.you} · ${texts.header.roles.OWNER}`);
    await userEvent.click(detail().getByRole("link", { name: d.back }));
    expect(router.state.location.pathname).toBe("/movimientos");
    expect(router.state.location.search).toBe("?mes=2026-10");
  });

  test("CA-10 uno que ya no existe avisa y vuelve a la lista", async () => {
    const { router } = await open("/movimientos/nada?mes=2026-10", {
      "/api/families/f1/items/nada": [failure(404, "FINANCIAL_TRACKING.FINANCIAL_ITEM_NOT_FOUND")],
      [METHODS]: [ok(methods)],
    });
    await screen.findByText(d.gone);
    expect(router.state.location.pathname).toBe("/movimientos");
  });

  test("CA-11 guarda solo lo cambiado y conserva lo archivado", async () => {
    const { api } = await openDetail({ [ITEM]: [ok(pan), ok(pan), ok(pan)] });
    await edit();
    expect(dialog().queryByRole("button", { name: f.incomeType })).toBeNull();
    await rename("Pan dulce");
    await click(dialog(), texts.profile.save);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(bodies(api, ITEM)).toEqual([{ title: "Pan dulce" }]);
    expect(bodies(api, `${ITEM}/category`)).toEqual([]);
  });

  test("sin cambios no envía nada", async () => {
    const { api } = await openDetail();
    await edit();
    await click(dialog(), texts.profile.save);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(bodies(api, ITEM)).toEqual([]);
  });

  test("CA-11 si solo se guardan los datos lo dice y reintenta lo que falta", async () => {
    const { api } = await openDetail({
      [ITEM]: many(ok(pan)),
      [`${ITEM}/category`]: [failure(400, "FINANCIAL_TRACKING.CATEGORY_NOT_ACTIVE"), ok(pan)],
    });
    await edit();
    await rename("Pan dulce");
    await userEvent.click(dialog().getByRole("radio", { name: "Alimentación" }));
    await click(dialog(), texts.profile.save);
    await dialog().findByText(f.partial);
    await click(dialog(), texts.profile.save);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(bodies(api, ITEM)).toHaveLength(1);
    expect(bodies(api, `${ITEM}/category`)).toEqual([
      { newCategoryId: "c1", newTagId: null },
      { newCategoryId: "c1", newTagId: null },
    ]);
  });

  test("CA-12 elimina tras confirmar y vuelve a la lista", async () => {
    const { router, api } = await openDetail({ [ITEM]: [ok(pan), done] });
    await click(detail(), d.delete);
    dialog().getByText(d.deleteMessage);
    expect(api.calls.filter((call) => call.path === ITEM)).toHaveLength(1);
    await click(dialog(), d.delete);
    await screen.findByText(d.deleted);
    expect(router.state.location.pathname).toBe("/movimientos");
    expect(screen.queryByRole("link", { name: /Pan/ })).toBeNull();
  });

  test("una transferencia unida no se puede cambiar aquí", async () => {
    const linked = { ...pan, transfer: { linked: true, direction: "OUT" } };
    await openDetail({ [ITEM]: [ok(linked)] });
    detail().getByText(d.transfer);
    expect(detail().queryByRole("button")).toBeNull();
  });

  test("CA-17 un cambio hecho en la app aparece al volver a la pestaña", async () => {
    await openDetail({ [ITEM]: [ok(pan), ok({ ...pan, note: "cambiado en la app" })] });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await detail().findByText("cambiado en la app");
  });
});
