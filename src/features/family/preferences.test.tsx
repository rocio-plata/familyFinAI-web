import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";

const t = texts.family;
const casa = { familyId: "f1", name: "Casa", role: "OWNER", defaultCurrency: "CLP" };
const me = { userId: "u1", role: "OWNER", displayName: "Ana" };
const ok = (body: unknown): Reply => ({ status: 200, body });
const done: Reply = { status: 204 };
const settings = (currency = "CLP", reasons: string[] = []) =>
  ok({ defaultCurrency: currency, currencyLocked: !!reasons.length, currencyLockReasons: reasons });
const cash = { id: "m1", name: "Efectivo", status: "ACTIVE" };
const card = { id: "m2", name: "Tarjeta", status: "ACTIVE" };
const old = { id: "m3", name: "Cheque", status: "DEPRECATED" };
const chosen = (method: typeof cash | null) =>
  ok({ paymentMethodId: method?.id ?? null, paymentMethod: method });

const base = "/api/families/f1";
const currencyPath = `${base}/settings/currency`;
const defaultPath = `${base}/me/default-payment-method`;
const methodsPath = `${base}/payment-methods?includeDeprecated=true`;

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(routes: Record<string, Reply[]> = {}) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/families/f1/invitations": [{ status: 200, body: [] }],
    "/api/me/families": [ok([casa])],
    [`${base}/members`]: [ok([me])],
    [`${base}/settings`]: [settings()],
    [defaultPath]: [chosen(cash)],
    [methodsPath]: [ok([cash, card, old])],
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  renderApp(session, "/familia");
  return api;
}

const dialog = () => within(screen.getByRole("dialog"));
const select = () => screen.findByRole<HTMLSelectElement>("combobox", { name: t.defaultMethod });
const options = (element: HTMLSelectElement) => [...element.options].map((one) => one.text);
const bodies = (api: ReturnType<typeof fakeApi>, path: string) =>
  api.calls.filter((call) => call.path === path && call.body).map((call) => call.body);
const change = async () => {
  await userEvent.click(await screen.findByRole("button", { name: t.changeCurrency }));
  await userEvent.selectOptions(dialog().getByRole("combobox", { name: t.currency }), "USD");
  await userEvent.click(dialog().getByRole("button", { name: texts.profile.save }));
};

describe("moneda", () => {
  test("CA-07 el Propietario la cambia", async () => {
    const api = await open({
      "/api/me/families": [ok([casa]), ok([{ ...casa, defaultCurrency: "USD" }])],
      [`${base}/settings`]: [settings(), settings("USD")],
      [currencyPath]: [done],
    });
    await change();
    await screen.findByText(t.summary("USD", 1));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(bodies(api, currencyPath)).toEqual([{ newCurrency: "USD" }]);
  });

  test.each([
    [["ITEMS_EXIST"], t.lockedMovements],
    [["ACTIVE_BUDGETS_EXIST"], t.lockedBudgets],
    [["ITEMS_EXIST", "ACTIVE_BUDGETS_EXIST"], t.lockedBoth],
  ])("CA-07 bloqueada por %s explica el motivo", async (reasons, text) => {
    await open({ [`${base}/settings`]: [settings("CLP", reasons)] });
    await screen.findByText(text);
    expect(screen.queryByRole("button", { name: t.changeCurrency })).toBeNull();
  });

  test("si se bloqueó mientras tanto, cierra y dice por qué", async () => {
    await open({
      [`${base}/settings`]: [settings(), settings("CLP", ["ITEMS_EXIST"])],
      [currencyPath]: [failure(409, "FAMILY.CURRENCY_LOCKED")],
    });
    await change();
    await screen.findByText(t.lockedMovements);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("un Integrante no puede cambiarla", async () => {
    const api = await open({
      "/api/me/families": [ok([{ ...casa, role: "MEMBER" }])],
      [`${base}/members`]: [ok([{ ...me, role: "MEMBER" }])],
    });
    await select();
    expect(screen.queryByRole("button", { name: t.changeCurrency })).toBeNull();
    expect(api.calls.some((call) => call.path === `${base}/settings`)).toBe(false);
  });
});

describe("medio de pago predeterminado", () => {
  test("CA-08 muestra el mío y ofrece solo los activos; cambiarlo lo guarda", async () => {
    const api = await open({ [defaultPath]: [chosen(cash), done, chosen(card)] });
    const field = await select();
    await waitFor(() => expect(field.value).toBe("m1"));
    expect(options(field)).toEqual(["Efectivo", "Tarjeta"]);
    await userEvent.selectOptions(field, "m2");
    await screen.findByText(t.defaultChanged("Tarjeta"));
    expect(bodies(api, defaultPath)).toEqual([{ paymentMethodId: "m2" }]);
    expect(field.value).toBe("m2");
  });

  test("sin predeterminado lo dice", async () => {
    await open({ [defaultPath]: [chosen(null)] });
    const field = await select();
    expect(options(field)[0]).toBe(t.noDefault);
    expect(field.value).toBe("");
  });

  test("sin medios activos explica dónde crearlos", async () => {
    await open({ [defaultPath]: [chosen(null)], [methodsPath]: [ok([old])] });
    await screen.findByText(t.noMethods);
  });

  test("si no se guarda, vuelve el anterior y se dice", async () => {
    await open({ [defaultPath]: [chosen(cash), "network"] });
    const field = await select();
    await userEvent.selectOptions(field, "m2");
    await screen.findByText(texts.auth.errors.offline);
    expect(field.value).toBe("m1");
  });

  test("si el elegido ya no está activo, se avisa y se actualiza la lista", async () => {
    await open({
      [defaultPath]: [
        chosen(cash),
        failure(400, "FINANCIAL_TRACKING.PAYMENT_METHOD_NOT_ACTIVE"),
        chosen(cash),
      ],
      [methodsPath]: [ok([cash, card]), ok([cash])],
    });
    const field = await select();
    await userEvent.selectOptions(field, "m2");
    await screen.findByText(t.methodGone);
    await waitFor(() => expect(options(field)).toEqual(["Efectivo"]));
  });
});
