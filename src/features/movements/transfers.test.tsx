import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";
import { currentMonth, monthRange } from "./rules";

const t = texts.movements.transfer;
const f = texts.movements.form;
const month = currentMonth();
const family = (id: string, name: string, currency = "CLP") => ({
  familyId: id,
  name,
  role: "OWNER",
  defaultCurrency: currency,
});
const ok = (body: unknown): Reply => ({ status: 200, body });
const many = (reply: Reply) => Array.from({ length: 6 }, () => reply);
const category = (id: string, type: string, name: string) => ({
  id,
  type,
  name,
  status: "ACTIVE",
  displayOrder: 0,
  tags: [],
});
const method = (id: string, name: string) => ({ id, name, status: "ACTIVE" });
const items = (id: string) => `/api/families/${id}/items?${new URLSearchParams(monthRange(month))}`;
const categories = (id: string) => `/api/families/${id}/categories?includeDeprecated=true`;
const methods = (id: string) => `/api/families/${id}/payment-methods?includeDeprecated=true`;

const link = (over: Record<string, unknown> = {}) => ({
  id: "tr1",
  direction: "OUT",
  counterpartFamilyName: "Casa",
  counterpartFamilyId: "f2",
  linked: true,
  canManage: true,
  ...over,
});
const part = (over: Record<string, unknown> = {}) => ({
  id: "i1",
  type: "EXPENSE",
  amount: { amount: 50000, currency: "CLP" },
  categoryId: "e1",
  tagId: null,
  paymentMethodId: "m1",
  title: "Arriendo",
  recordedBy: "u1",
  occurredOn: new Date().toISOString(),
  createdAt: new Date().toISOString(),
  transfer: link(),
  ...over,
});
const both = {
  id: "tr1",
  own: part(),
  counterpart: part({
    id: "i2",
    type: "INCOME",
    categoryId: "i2c",
    paymentMethodId: "m2",
    transfer: link({ direction: "IN", counterpartFamilyName: "Personal" }),
  }),
};

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(
  at = "/movimientos",
  routes: Record<string, Reply[]> = {},
  families = [family("f1", "Personal"), family("f2", "Casa"), family("f3", "Viaje", "USD")],
) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [ok(families)],
    "/api/families/f1/members": many(ok([])),
    [items("f1")]: many(ok([part()])),
    [categories("f1")]: many(
      ok([category("e1", "EXPENSE", "Vivienda"), category("e1i", "INCOME", "Sueldo")]),
    ),
    [categories("f2")]: many(
      ok([category("i2c", "INCOME", "Aportes"), category("e2", "EXPENSE", "Luz")]),
    ),
    [methods("f1")]: many(ok([method("m0", "Efectivo"), method("m1", "Transferencia")])),
    [methods("f2")]: many(ok([method("m2", "Transferencia")])),
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  return { router: renderApp(session, at), api };
}

const dialog = () => within(screen.getByRole("dialog"));
const side = (name: string) => within(dialog().getByRole("group", { name }));
const click = (name: string) => userEvent.click(dialog().getByRole("button", { name }));
const field = (name: string) => dialog().getByRole<HTMLInputElement>("textbox", { name });
const calls = (api: ReturnType<typeof fakeApi>, path: string) =>
  api.calls.filter((call) => call.path === path && call.body).map((call) => call.body);

async function openTransfer() {
  await userEvent.click(await screen.findByRole("button", { name: f.create }));
  await click(t.type);
}
async function fill() {
  await userEvent.type(field(f.amount), "50000");
  await userEvent.type(field(f.concept), "Arriendo");
  await userEvent.selectOptions(dialog().getByRole("combobox", { name: t.destination }), "f2");
  await userEvent.click(await side(t.from("Personal")).findByRole("radio", { name: "Vivienda" }));
  await userEvent.click(await side(t.into("Casa")).findByRole("radio", { name: "Aportes" }));
  await side(t.into("Casa")).findByRole("option", { name: "Transferencia" });
}

const PATH = "/api/families/f1/transfers";

describe("transferencias", () => {
  test("CA-13 con una sola familia no se ofrece", async () => {
    await open("/movimientos", {}, [family("f1", "Personal")]);
    await userEvent.click(await screen.findByRole("button", { name: f.create }));
    expect(dialog().queryByRole("button", { name: t.type })).toBeNull();
  });

  test("CA-13 crea las dos partes, con aviso y el medio «Transferencia» propuesto", async () => {
    const { api } = await open("/movimientos", { [PATH]: [{ status: 201, body: both }] });
    await openTransfer();
    expect(dialog().getByRole<HTMLOptionElement>("option", { name: /Viaje/ }).disabled).toBe(true);
    await fill();
    dialog().getByText(t.privacy("Personal", "Casa"));
    await click(t.save);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    screen.getByText(t.saved);
    expect(calls(api, PATH)).toEqual([
      {
        id: expect.any(String),
        direction: "OUT",
        counterpartFamilyId: "f2",
        amount: 50000,
        currency: "CLP",
        title: "Arriendo",
        occurredOn: expect.any(String),
        own: { categoryId: "e1", paymentMethodId: "m1" },
        counterpart: { categoryId: "i2c", paymentMethodId: "m2" },
      },
    ]);
  });

  test("CA-13 «Invertir» cambia el sentido y las categorías ofrecidas", async () => {
    await open();
    await openTransfer();
    await userEvent.selectOptions(dialog().getByRole("combobox", { name: t.destination }), "f2");
    await click(t.invert);
    await side(t.into("Personal")).findByRole("radio", { name: "Sueldo" });
    await side(t.from("Casa")).findByRole("radio", { name: "Luz" });
  });

  test("conserva lo escrito al pasar de gasto a transferencia y volver", async () => {
    await open();
    await userEvent.click(await screen.findByRole("button", { name: f.create }));
    await userEvent.type(field(f.concept), "Arriendo");
    await click(t.type);
    expect(field(f.concept).value).toBe("Arriendo");
    await click(f.expenseType);
    expect(field(f.concept).value).toBe("Arriendo");
  });

  test("CA-14 reintentar tras un fallo de red envía el mismo identificador", async () => {
    const { api } = await open("/movimientos", {
      [PATH]: ["network", { status: 201, body: both }],
    });
    await openTransfer();
    await fill();
    await click(t.save);
    await dialog().findByText(texts.auth.errors.offline);
    await click(t.save);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const [first, second] = calls(api, PATH) as { id: string }[];
    expect(second?.id).toBe(first?.id);
  });

  test("el rechazo de una de las partes se muestra en su familia", async () => {
    await open("/movimientos", {
      [PATH]: [
        {
          status: 400,
          body: {
            error: "FINANCIAL_TRACKING.CATEGORY_NOT_ACTIVE",
            details: { side: "COUNTERPART" },
          },
        },
      ],
    });
    await openTransfer();
    await fill();
    await click(t.save);
    await side(t.into("Casa")).findByText(f.categoryGone);
    expect(side(t.from("Personal")).queryByText(f.categoryGone)).toBeNull();
  });

  test("CA-15 cada parte dice a o desde qué familia es", async () => {
    await open("/movimientos", {
      [items("f1")]: many(
        ok([
          part(),
          part({
            id: "i3",
            title: "Vuelta",
            type: "INCOME",
            transfer: link({ direction: "IN", counterpartFamilyName: "Viaje" }),
          }),
        ]),
      ),
    });
    await screen.findByRole("link", { name: new RegExp(t.to("Casa")) });
    screen.getByRole("link", { name: new RegExp(t.fromFamily("Viaje")) });
  });

  const detail = () => within(screen.getByRole("region", { name: texts.movements.detail.label }));
  const openPart = async (item: unknown, routes: Record<string, Reply[]> = {}) => {
    const result = await open("/movimientos/i1", {
      "/api/families/f1/items/i1": many(ok(item)),
      ...routes,
    });
    await screen.findByRole("heading", { level: 2, name: "Arriendo" });
    return result;
  };

  test("CA-16 sin estar en las dos no hay acciones y se dice por qué", async () => {
    await openPart(part({ transfer: link({ canManage: false, counterpartFamilyId: null }) }));
    detail().getByText(t.notManageable);
    expect(detail().queryByRole("button")).toBeNull();
  });

  test("las partes ya separadas se gestionan como un movimiento normal", async () => {
    await openPart(part({ transfer: link({ linked: false }) }));
    detail().getByText(t.separated("Personal"));
    detail().getByRole("button", { name: texts.movements.detail.edit });
  });

  test("con una familia eliminada lo dice y se gestiona como un movimiento normal", async () => {
    await openPart(
      part({
        transfer: link({
          linked: false,
          counterpartFamilyId: null,
          counterpartFamilyDeleted: true,
        }),
      }),
    );
    detail().getByText(t.to("Casa (familia eliminada)"));
    detail().getByText(t.separatedByDeletion("Personal"));
    detail().getByRole("button", { name: texts.movements.detail.edit });
    detail().getByRole("button", { name: texts.movements.detail.delete });
  });

  test("edita las dos partes enviando solo lo cambiado", async () => {
    const at = `${PATH}/tr1`;
    const { api } = await openPart(part(), { [at]: [ok(both), ok(both)] });
    await userEvent.click(detail().getByRole("button", { name: t.edit }));
    await screen.findByRole("dialog");
    await side(t.into("Casa")).findByRole("radio", { name: "Aportes" });
    await userEvent.clear(field(f.amount));
    await userEvent.type(field(f.amount), "70000");
    await click(texts.profile.save);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(calls(api, at)).toEqual([{ amount: 70000, currency: "CLP" }]);
  });

  test("elimina en las dos familias tras confirmar", async () => {
    const at = `${PATH}/tr1`;
    const { api, router } = await openPart(part(), { [at]: [{ status: 204 }] });
    await userEvent.click(detail().getByRole("button", { name: t.delete }));
    dialog().getByText(t.deleteMessage("Personal", "Casa"));
    await click(t.delete);
    await screen.findByText(t.deleted);
    expect(router.state.location.pathname).toBe("/movimientos");
    expect(api.calls.filter((call) => call.path === at)).toHaveLength(1);
  });
});

test("tras pulsar «+» o «−» se sigue escribiendo en el monto", async () => {
  await open();
  await userEvent.click(await screen.findByRole("button", { name: f.create }));
  await userEvent.type(field(f.amount), "1500");
  await click(f.add);
  expect(document.activeElement).toBe(field(f.amount));
  await userEvent.keyboard("200");
  await click(f.subtract);
  await userEvent.keyboard("100");
  expect(field(f.amount).value).toBe("1500+200-100");
});
