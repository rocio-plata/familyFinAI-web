import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";

const t = texts.paymentMethods;
const path = (family: string) => `/api/families/${family}/payment-methods?includeDeprecated=true`;
const uno = { familyId: "f1", name: "Familia Uno", role: "OWNER" };
const dos = { familyId: "f2", name: "Familia Dos", role: "MEMBER" };
const ok = (body: unknown): Reply => ({ status: 200, body });
const method = (name: string, status = "ACTIVE") => ({ id: name, name, status });
const all = [method("Efectivo"), method("Cheque", "DEPRECATED"), method("Banco")];

beforeEach(() => sessionStorage.clear());

async function open(
  at = "/medios-de-pago",
  methods: Reply[] = [ok(all)],
  routes: Record<string, Reply[]> = {},
) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [ok([uno, dos])],
    [path("f1")]: methods,
    [path("f2")]: [ok([])],
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  return { router: renderApp(session, at), api };
}

const main = () => within(screen.getByRole("main"));
const names = (label: string) =>
  within(screen.getByRole("list", { name: label }))
    .getAllByRole("listitem")
    .map((item) => item.querySelector("span")?.textContent);
const select = async (from: string, to: string) => {
  await userEvent.click(screen.getByRole("button", { name: new RegExp(from) }));
  await userEvent.click(screen.getByRole("button", { name: new RegExp(`^${to}`) }));
};

describe("lista de medios de pago", () => {
  test("CA-01 se llega desde el menú, con el nombre de la familia", async () => {
    // «Inicio» también los pide, así que hay una respuesta para cada vez
    const { router } = await open("/", [ok(all), ok(all)]);
    await userEvent.click(
      within(screen.getByRole("navigation")).getByRole("link", {
        name: texts.sections.paymentMethods,
      }),
    );
    expect(router.state.location.pathname).toBe("/medios-de-pago");
    await main().findByText("Efectivo");
    main().getByRole("heading", { level: 1, name: texts.sections.paymentMethods });
    main().getByText(uno.name);
    expect(document.title).toBe(`${texts.sections.paymentMethods} · ${texts.appName}`);
  });

  test("CA-02 y CA-03 activos en el orden del backend y archivados aparte", async () => {
    await open();
    await main().findByText("Efectivo");
    expect(names(t.listLabel)).toEqual(["Efectivo", "Banco"]);
    await userEvent.click(screen.getByText(`${t.archivedTitle} (1)`));
    expect(names(t.archivedTitle)).toEqual(["Cheque"]);
    within(screen.getByRole("list", { name: t.archivedTitle })).getByText(t.archived);
  });

  test("sin medios lo dice y no muestra la sección de archivados", async () => {
    await open("/medios-de-pago", [ok([])]);
    await screen.findByText(t.empty);
    expect(screen.queryByText(new RegExp(t.archivedTitle))).toBeNull();
  });

  test("si falla ofrece reintentar", async () => {
    await open("/medios-de-pago", ["network", ok(all)]);
    await screen.findByText(t.loadError);
    await userEvent.click(screen.getByRole("button", { name: texts.auth.retry }));
    await screen.findByText("Efectivo");
  });

  test("CA-04 al cambiar de familia se ven los suyos", async () => {
    await open();
    await main().findByText("Efectivo");
    await select(uno.name, dos.name);
    await screen.findByText(t.empty);
    expect(screen.queryByText("Efectivo")).toBeNull();
  });

  test("CA-11 un cambio hecho en la app aparece al volver a la pestaña", async () => {
    await open("/medios-de-pago", [ok([method("Efectivo")]), ok(all)]);
    await screen.findByText("Efectivo");
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await screen.findByText("Banco");
  });
});

describe("crear y renombrar", () => {
  const CREATE = "/api/families/f1/payment-methods";
  const ONE = `${CREATE}/Banco`;
  const name = () => screen.getByRole<HTMLInputElement>("textbox", { name: t.name });
  const press = (label: string) => userEvent.click(screen.getByRole("button", { name: label }));
  const sent = (api: ReturnType<typeof fakeApi>, at: string) =>
    api.calls.filter((call) => call.path === at).map((call) => call.body);

  async function openForm(button: string, routes: Record<string, Reply[]>, lists = [ok(all)]) {
    const result = await open("/medios-de-pago", lists, routes);
    await userEvent.click(await screen.findByRole("button", { name: button }));
    return result;
  }

  test("CA-05 crea uno y aparece en la lista", async () => {
    const created = method("Vale");
    const { api } = await openForm(t.create, { [CREATE]: [{ status: 201, body: created }] }, [
      ok(all),
      ok([...all, created]),
    ]);
    expect(name().maxLength).toBe(40);
    await userEvent.type(name(), "  Vale ");
    screen.getByText("7 / 40");
    await press(texts.profile.save);

    await screen.findByText("Vale");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(sent(api, CREATE)).toEqual([{ name: "Vale" }]);
  });

  test("sin nombre no se envía", async () => {
    const { api } = await openForm(t.create, {});
    await userEvent.type(name(), "   ");
    await press(texts.profile.save);
    screen.getByText(t.nameRequired);
    expect(sent(api, CREATE)).toEqual([]);
  });

  test("repetido se indica junto al campo, y sin conexión se conserva lo escrito", async () => {
    await openForm(t.create, {
      [CREATE]: [failure(409, "FINANCIAL_TRACKING.DUPLICATE_PAYMENT_METHOD_NAME"), "network"],
    });
    await userEvent.type(name(), "Efectivo");
    await press(texts.profile.save);
    await screen.findByText(t.duplicateName);
    expect(name().getAttribute("aria-invalid")).toBe("true");
    await press(texts.profile.save);
    await screen.findByText(texts.auth.errors.offline);
    expect(name().value).toBe("Efectivo");
  });

  test("CA-06 renombra y solo los activos lo ofrecen", async () => {
    const renamed = { ...method("Banco"), name: "Cuenta" };
    const { api } = await openForm(t.renameMethod("Banco"), { [ONE]: [ok(renamed)] }, [
      ok(all),
      ok([method("Efectivo"), renamed]),
    ]);
    expect(screen.queryByRole("button", { name: t.renameMethod("Cheque") })).toBeNull();
    expect(name().value).toBe("Banco");
    await userEvent.clear(name());
    await userEvent.type(name(), "Cuenta");
    await press(texts.profile.save);

    await screen.findByText("Cuenta");
    expect(screen.queryByText("Banco")).toBeNull();
    expect(sent(api, ONE)).toEqual([{ name: "Cuenta" }]);
  });

  test("renombrar sin cambios no envía nada", async () => {
    const { api } = await openForm(t.renameMethod("Banco"), {});
    await press(texts.profile.save);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(sent(api, ONE)).toEqual([]);
  });

  test("si ya no existe avisa y actualiza", async () => {
    await openForm(
      t.renameMethod("Banco"),
      { [ONE]: [failure(404, "FINANCIAL_TRACKING.PAYMENT_METHOD_NOT_FOUND")] },
      [ok(all), ok([method("Efectivo")])],
    );
    await userEvent.type(name(), "!");
    await press(texts.profile.save);
    await screen.findByText(t.gone);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText("Banco")).toBeNull();
  });
});

describe("archivar, reactivar y eliminar", () => {
  const BASE = "/api/families/f1/payment-methods";
  const done: Reply = { status: 204, body: undefined };
  const isDefault = failure(409, "FINANCIAL_TRACKING.PAYMENT_METHOD_IS_SOMEONES_DEFAULT");
  const inUse = failure(409, "FINANCIAL_TRACKING.PAYMENT_METHOD_HAS_ASSOCIATED_ITEMS");
  const press = (label: string) => userEvent.click(screen.getByRole("button", { name: label }));
  const dialog = () => within(screen.getByRole("dialog"));
  const confirm = (label: string) => userEvent.click(dialog().getByRole("button", { name: label }));
  const archivedBank = [
    method("Efectivo"),
    method("Cheque", "DEPRECATED"),
    method("Banco", "DEPRECATED"),
  ];
  const sent = (api: ReturnType<typeof fakeApi>, at: string) =>
    api.calls.filter((call) => call.path === at);

  async function openList(routes: Record<string, Reply[]>, lists = [ok(all)]) {
    const result = await open("/medios-de-pago", lists, routes);
    await screen.findByText("Efectivo");
    return result;
  }
  const showArchived = () => userEvent.click(screen.getByText(new RegExp(t.archivedTitle)));

  test("CA-07 archiva tras confirmar y pasa a los archivados", async () => {
    const { api } = await openList({ [`${BASE}/Banco/deprecate`]: [done] }, [
      ok(all),
      ok(archivedBank),
    ]);
    await press(t.archiveMethod("Banco"));
    dialog().getByText(t.archiveMessage);
    expect(sent(api, `${BASE}/Banco/deprecate`)).toEqual([]);
    await confirm(t.archive);

    await waitFor(() => expect(names(t.listLabel)).toEqual(["Efectivo"]));
    screen.getByText(`${t.archivedTitle} (2)`);
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { level: 1, name: texts.sections.paymentMethods }),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("CA-08 reactiva sin confirmar, vuelve a su lugar y avisa", async () => {
    await openList({ [`${BASE}/Cheque/reactivate`]: [done] }, [
      ok(all),
      ok([method("Efectivo"), method("Cheque"), method("Banco")]),
    ]);
    await showArchived();
    await press(t.reactivateMethod("Cheque"));

    await screen.findByText(t.reactivated);
    expect(names(t.listLabel)).toEqual(["Efectivo", "Cheque", "Banco"]);
    expect(screen.queryByText(new RegExp(t.archivedTitle))).toBeNull();
  });

  test("CA-09 elimina tras confirmar", async () => {
    await openList({ [`${BASE}/Banco`]: [done] }, [ok(all), ok(all.slice(0, 2))]);
    await press(t.deleteMethod("Banco"));
    dialog().getByText(t.deleteMessage);
    await confirm(t.delete);
    await waitFor(() => expect(names(t.listLabel)).toEqual(["Efectivo"]));
  });

  test("CA-09 con movimientos ofrece archivarlo", async () => {
    await openList({ [`${BASE}/Banco`]: [inUse], [`${BASE}/Banco/deprecate`]: [done] }, [
      ok(all),
      ok(archivedBank),
    ]);
    await press(t.deleteMethod("Banco"));
    await confirm(t.delete);
    await screen.findByText(t.inUseOfferArchive);
    await confirm(t.archive);
    await waitFor(() => expect(names(t.listLabel)).toEqual(["Efectivo"]));
  });

  test("CA-09 un archivado con movimientos solo lo informa", async () => {
    await openList({ [`${BASE}/Cheque`]: [inUse] });
    await showArchived();
    await press(t.deleteMethod("Cheque"));
    await confirm(t.delete);
    await screen.findByText(t.inUseArchived);
    expect(
      dialog()
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual([t.understood]);
  });

  test.each([
    ["archivar", "Banco/deprecate", () => t.archiveMethod("Banco"), () => t.archive],
    ["eliminar", "Banco", () => t.deleteMethod("Banco"), () => t.delete],
  ])("CA-10 al %s un predeterminado no cambia nada y se explica", async (_, at, open_, ok_) => {
    await openList({ [`${BASE}/${at}`]: [isDefault] });
    await press(open_());
    await confirm(ok_());
    await screen.findByText(t.isDefault);
    await confirm(t.understood);
    expect(names(t.listLabel)).toEqual(["Efectivo", "Banco"]);
  });

  test("sin conexión no cambia nada y lo dice", async () => {
    await openList({ [`${BASE}/Cheque/reactivate`]: ["network"] });
    await showArchived();
    await press(t.reactivateMethod("Cheque"));
    await screen.findByText(texts.auth.errors.offline);
    expect(names(t.listLabel)).toEqual(["Efectivo", "Banco"]);
  });

  test("mientras se guarda un cambio no se puede lanzar otro", async () => {
    await openList({ [`${BASE}/Cheque/reactivate`]: ["pending"] });
    await showArchived();
    await press(t.reactivateMethod("Cheque"));
    for (const label of [t.create, t.renameMethod("Banco"), t.deleteMethod("Banco")]) {
      expect(screen.getByRole<HTMLButtonElement>("button", { name: label }).disabled).toBe(true);
    }
  });
});
