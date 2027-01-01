import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";

const t = texts.family;
const casa = { familyId: "f1", name: "Casa Ñandú", role: "OWNER", defaultCurrency: "CLP" };
const viaje = { familyId: "f2", name: "Viaje", role: "OWNER", defaultCurrency: "CLP" };
const me = { userId: "u1", role: "OWNER", displayName: "Ana", email: "ana@example.com" };
const impact = {
  items: 128,
  budgets: 1,
  categories: 14,
  paymentMethods: 0,
  members: 3,
  transfers: 2,
};
const ok = (body: unknown): Reply => ({ status: 200, body });
const done: Reply = { status: 204 };
const PATH = "/api/families/f1/deletion";
const IMPACT = "/api/families/f1/deletion-impact";

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(routes: Record<string, Reply[]>, families: Reply[] = [ok([casa, viaje])]) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": families,
    "/api/families/f1/members": [ok([me]), ok([me])],
    "/api/families/f1/invitations": [ok([]), ok([])],
    "/api/families/f1/settings": [
      ok({ currencyLocked: false, currencyLockReasons: [] }),
      ok({ currencyLocked: false, currencyLockReasons: [] }),
    ],
    "/api/families/f1/me/default-payment-method": [ok({ paymentMethodId: null })],
    "/api/families/f1/payment-methods?includeDeprecated=true": [ok([])],
    [IMPACT]: [ok(impact)],
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  const router = renderApp(session, "/familia");
  await screen.findByRole("list", { name: t.membersTitle });
  return { api, router };
}

const dialog = () => within(screen.getByRole("dialog"));
const press = (name: string) => userEvent.click(dialog().getByRole("button", { name }));
const field = () => dialog().getByRole<HTMLInputElement>("textbox");
const confirmButton = () =>
  dialog().getByRole<HTMLButtonElement>("button", { name: t.deleteConfirm });
const sent = (api: ReturnType<typeof fakeApi>, path = PATH) =>
  api.calls.filter((call) => call.path === path);

async function risks() {
  await userEvent.click(screen.getByRole("button", { name: t.delete }));
  await dialog().findByRole("button", { name: t.deleteContinue });
}

async function typeName(name = casa.name) {
  await risks();
  await press(t.deleteContinue);
  await userEvent.type(field(), name);
}

describe("eliminar la familia", () => {
  test("CA-05 enseña lo que se pierde, sin lo que no hay", async () => {
    await open({});
    await risks();
    dialog().getByRole("heading", { name: t.deleteTitle(casa.name) });
    dialog().getByText(t.irreversible);
    expect(
      dialog()
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual(["128 movimientos", "1 presupuesto", "14 categorías, con sus etiquetas"]);
    dialog().getByText(t.lostAccess(2));
    dialog().getByText(t.lostTransfers(2));
  });

  test("CA-05 si no se pudo calcular, no deja continuar y permite reintentar", async () => {
    await open({ [IMPACT]: ["network", ok(impact)] });
    await userEvent.click(screen.getByRole("button", { name: t.delete }));
    await dialog().findByText(t.deleteLoadError);
    expect(dialog().queryByRole("button", { name: t.deleteContinue })).toBeNull();
    await press(texts.auth.retry);
    await dialog().findByRole("button", { name: t.deleteContinue });
  });

  test("CA-06 solo se elimina con el nombre tal cual, tampoco con Enter", async () => {
    const { api } = await open({});
    await typeName("casa ñandú");
    expect(document.activeElement).toBe(field());
    expect(confirmButton().disabled).toBe(true);
    const reason = confirmButton().getAttribute("aria-describedby");
    expect(document.getElementById(reason ?? "")?.textContent).toBe(t.deleteTypeHint);
    await userEvent.type(field(), "{Enter}");
    await userEvent.clear(field());
    await userEvent.type(field(), "Casa Nandu{Enter}");
    expect(sent(api)).toHaveLength(0);

    await userEvent.clear(field());
    await userEvent.type(field(), ` ${casa.name} `);
    expect(confirmButton().disabled).toBe(false);
  });

  test.each(["riesgos", "nombre"])(
    "CA-07 cerrar en el paso de %s no elimina nada",
    async (step) => {
      const { api } = await open({});
      await (step === "riesgos" ? risks() : typeName());
      await press(texts.auth.cancel);
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(sent(api)).toHaveLength(0);
    },
  );

  test("CA-08 va a «Inicio» con la primera familia y el aviso", async () => {
    const { api, router } = await open({ [PATH]: [done] }, [ok([casa, viaje]), ok([viaje])]);
    await typeName();
    await press(t.deleteConfirm);
    await screen.findByText(texts.header.familyDeleted(casa.name), { exact: false });
    expect(screen.queryByText(texts.header.familyGone, { exact: false })).toBeNull();
    expect(router.state.location.pathname).toBe("/");
    expect(sent(api).map((call) => call.body)).toEqual([{ confirmationName: casa.name }]);
    within(screen.getByRole("banner")).getByRole("button", { name: /Viaje/ });

    await userEvent.click(screen.getByRole("button", { name: texts.header.dismiss }));
    expect(screen.queryByText(texts.header.familyDeleted(casa.name), { exact: false })).toBeNull();
  });

  test("CA-04 con una sola familia está deshabilitado y dice por qué", async () => {
    await open({}, [ok([casa])]);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: t.delete }).disabled).toBe(true);
    screen.getByText(t.deleteOnlyFamily);
  });

  test("CA-11 si ya no es Propietario, avisa y desaparecen las acciones", async () => {
    await open({ [PATH]: [failure(403, "FAMILY.INSUFFICIENT_ROLE")] }, [
      ok([casa, viaje]),
      ok([{ ...casa, role: "MEMBER" }, viaje]),
    ]);
    await typeName();
    await press(t.deleteConfirm);
    await screen.findByText(t.noPermission);
    await waitFor(() => expect(screen.queryByRole("button", { name: t.delete })).toBeNull());
    expect(screen.queryByRole("button", { name: t.rename })).toBeNull();
  });

  test("si otra persona cambió el nombre, vuelve a los riesgos con el nuevo", async () => {
    await open({ [PATH]: [failure(409, "FAMILY_ACCESS.DELETION_NAME_MISMATCH")] }, [
      ok([casa, viaje]),
      ok([{ ...casa, name: "Playa" }, viaje]),
    ]);
    await typeName();
    await press(t.deleteConfirm);
    await dialog().findByRole("heading", { name: t.deleteTitle("Playa") });
    dialog().getByText(t.deleteNameChanged);
    await press(t.deleteContinue);
    expect(field().value).toBe("");
  });

  test("CA-12 sin respuesta pero eliminada, lo da por hecho", async () => {
    await open({ [PATH]: ["network"] }, [ok([casa, viaje]), ok([viaje]), ok([viaje])]);
    await typeName();
    await press(t.deleteConfirm);
    await screen.findByText(texts.header.familyDeleted(casa.name), { exact: false });
  });

  test("CA-12 sin respuesta y sigue, permite repetir", async () => {
    const { api } = await open({ [PATH]: ["network", done] }, [
      ok([casa, viaje]),
      ok([casa, viaje]),
      ok([viaje]),
    ]);
    await typeName();
    await press(t.deleteConfirm);
    await dialog().findByText(t.notDeleted);
    await press(t.deleteConfirm);
    await screen.findByText(texts.header.familyDeleted(casa.name), { exact: false });
    expect(sent(api)).toHaveLength(2);
  });

  test("CA-12 si no se puede comprobar lo dice, y el reintento que ya no la encuentra no es un error", async () => {
    await open({ [PATH]: ["network", failure(403, "FAMILY.NOT_A_MEMBER")] }, [
      ok([casa, viaje]),
      "network",
      ok([viaje]),
    ]);
    await typeName();
    await press(t.deleteConfirm);
    await dialog().findByText(t.deleteUnknown);
    await press(t.deleteConfirm);
    await screen.findByText(texts.header.familyDeleted(casa.name), { exact: false });
    expect(screen.queryByText(texts.header.familyGone, { exact: false })).toBeNull();
  });

  test("CA-12 si al volver la conexión ya no está, el aviso es el de eliminada", async () => {
    await open({ [PATH]: ["network"] }, [ok([casa, viaje]), "network", ok([viaje])]);
    await typeName();
    await press(t.deleteConfirm);
    await dialog().findByText(t.deleteUnknown);
    window.dispatchEvent(new Event("online"));
    await screen.findByText(texts.header.familyDeleted(casa.name), { exact: false });
    expect(screen.queryByText(texts.header.familyGone, { exact: false })).toBeNull();
  });
});

describe("cambiar el nombre", () => {
  const RENAME = "/api/families/f1";
  const openRename = () => userEvent.click(screen.getByRole("button", { name: t.rename }));
  const rename = async (name: string) => {
    await openRename();
    await userEvent.clear(field());
    if (name) await userEvent.type(field(), name);
    await press(texts.profile.save);
  };

  test("CA-01 se ve al momento en «Mi familia» y en el selector", async () => {
    const { api } = await open({ [RENAME]: [done] }, [ok([casa, viaje]), "pending"]);
    await rename(" Playa ");
    await screen.findByText(t.renamed("Playa"));
    expect(sent(api, RENAME)[0]?.body).toEqual({ name: "Playa" });
    within(screen.getByRole("banner")).getByRole("button", { name: /Playa/ });
    expect(screen.queryByText(casa.name)).toBeNull();
  });

  test.each([
    ["", t.nameRequired],
    ["Casa 🏠", t.nameEmoji],
    ["viaje", t.nameTaken],
  ])("CA-02 «%s» no vale y no se envía", async (name, reason) => {
    const { api } = await open({});
    await rename(name);
    dialog().getByText(reason);
    expect(sent(api, RENAME)).toHaveLength(0);
  });

  test("sin cambios solo cierra; con cambios, salir pide confirmación", async () => {
    const { api } = await open({});
    await openRename();
    await press(texts.profile.save);
    expect(screen.queryByRole("dialog")).toBeNull();
    await openRename();
    await userEvent.type(field(), " 2");
    await press(texts.auth.cancel);
    dialog().getByText(texts.profile.discardTitle);
    expect(sent(api, RENAME)).toHaveLength(0);
  });

  test("CA-03 el Integrante no ve ninguna de las dos acciones", async () => {
    await open({}, [ok([{ ...casa, role: "MEMBER" }, viaje])]);
    expect(screen.queryByRole("button", { name: t.rename })).toBeNull();
    expect(screen.queryByRole("button", { name: t.delete })).toBeNull();
  });
});
