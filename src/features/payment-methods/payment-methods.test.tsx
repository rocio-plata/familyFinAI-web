import { act, screen, within } from "@testing-library/react";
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
  await userEvent.click(screen.getByRole("button", { name: new RegExp(to) }));
};

describe("lista de medios de pago", () => {
  test("CA-01 se llega desde el menú, con el nombre de la familia", async () => {
    const { router } = await open("/");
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
