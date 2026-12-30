import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";

const t = texts.header;
const FAMILIES = "/api/me/families";
const uno = { familyId: "f1", name: "Familia Uno", role: "OWNER" };
const dos = { familyId: "f2", name: "Familia Dos", role: "MEMBER" };
const UNREAD = "/api/me/notifications/unread-count";
const PROFILE = "/api/me/profile";
const unread = (count: number): Reply => ({ status: 200, body: { count } });
const profile = (displayName: string): Reply => ({
  status: 200,
  body: { userId: "u1", email: "ana@example.com", displayName },
});
const list = (...families: object[]): Reply => ({ status: 200, body: families });

beforeEach(() => sessionStorage.clear());

async function open(replies: Reply[], path = "/", routes: Record<string, Reply[]> = {}) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/auth/web/logout": [{ status: 204 }],
    [FAMILIES]: replies,
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  const router = renderApp(session, path);
  return { api, session, router };
}

const header = () => within(screen.getByRole("banner"));
const selector = (name: string) =>
  header().findByRole("button", { name: new RegExp(`^${t.activeFamily}\\s*${name}`) });
const options = () => within(screen.getByRole("list", { name: t.families }));
const stored = () => Object.values({ ...sessionStorage }).join("");
const returnToTab = () =>
  act(async () => void document.dispatchEvent(new Event("visibilitychange")));

describe("familia activa", () => {
  test("CA-01 muestra nombre y rol de la primera", async () => {
    await open([list(uno, dos)]);
    expect((await selector(uno.name)).textContent).toContain(t.roles.OWNER);
  });

  test("CA-02 y CA-03 el selector marca la activa y elegir otra cambia cabecera y sección", async () => {
    await open([list(uno, dos)]);
    await userEvent.click(await selector(uno.name));
    const active = options().getByRole("button", { name: new RegExp(`^${uno.name}`) });
    expect(active.getAttribute("aria-current")).toBe("true");
    expect(document.activeElement).toBe(active);

    await userEvent.click(options().getByRole("button", { name: new RegExp(`^${dos.name}`) }));

    const button = await selector(dos.name);
    expect(button.textContent).toContain(t.roles.MEMBER);
    expect(document.activeElement).toBe(button);
    expect(screen.queryByRole("list", { name: t.families })).toBeNull();
    within(screen.getByRole("main")).getByText(dos.name);
    await userEvent.click(screen.getByRole("link", { name: texts.sections.reports }));
    within(screen.getByRole("main")).getByText(dos.name);
  });

  test("Escape y atrás cierran el selector sin cambiar de sección", async () => {
    const { router } = await open([list(uno)], "/reportes");
    await act(() => router.navigate("/presupuestos"));
    const button = await selector(uno.name);

    await userEvent.click(button);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("list", { name: t.families })).toBeNull();
    expect(document.activeElement).toBe(button);

    await userEvent.click(button);
    await act(() => router.navigate(-1));
    expect(screen.queryByRole("list", { name: t.families })).toBeNull();
    expect(router.state.location.pathname).toBe("/presupuestos");
  });

  test("CA-04 conserva la elegida al recargar y no la de otra persona", async () => {
    sessionStorage.setItem(
      "familyfin-active-family",
      JSON.stringify({ userId: "u1", familyId: "f2" }),
    );
    await open([list(uno, dos)]);
    await selector(dos.name);
  });

  test("CA-04 ignora lo guardado por otra persona", async () => {
    sessionStorage.setItem(
      "familyfin-active-family",
      JSON.stringify({ userId: "otra", familyId: "f2" }),
    );
    await open([list(uno, dos)]);
    await selector(uno.name);
  });

  test("CA-12 sin familias lo explica", async () => {
    await open([list()]);
    await screen.findByText(t.noFamiliesDetail);
    header().getByText(t.noFamilies);
  });

  test("si fallan las familias ofrece reintentar", async () => {
    await open(["network", list(uno)]);
    await userEvent.click(await screen.findByRole("button", { name: texts.auth.retry }));
    await selector(uno.name);
    expect(screen.queryByText(t.familiesError)).toBeNull();
  });

  test("CA-13 al volver a la pestaña actualiza; si la activa desapareció pasa a la favorita y avisa", async () => {
    await open([
      list(uno, dos),
      list(uno, { ...dos, name: "Familia Nueva" }),
      "network",
      list(dos),
    ]);
    await selector(uno.name);
    await userEvent.click(await selector(uno.name));
    await userEvent.click(options().getByRole("button", { name: new RegExp(`^${dos.name}`) }));

    await returnToTab();
    await selector("Familia Nueva");
    // un fallo al actualizar conserva lo que se veía
    await returnToTab();
    await selector("Familia Nueva");
    expect(screen.queryByText(t.familiesError)).toBeNull();

    await act(async () => void window.dispatchEvent(new Event("online")));
    await selector(dos.name);
    expect(screen.queryByText(t.familyGone, { exact: false })).toBeNull();
  });

  test("CA-13 avisa al perder la familia activa", async () => {
    await open([list(dos, uno), list(uno)]);
    await selector(dos.name);
    await returnToTab();
    await selector(uno.name);
    screen.getByText(`${t.familyGone} ${t.nowViewing(uno.name)}`);
    await userEvent.click(screen.getByRole("button", { name: t.dismiss }));
    expect(screen.queryByText(t.familyGone, { exact: false })).toBeNull();
  });

  test("CA-14 al cerrar sesión se borra la familia recordada", async () => {
    const { session } = await open([list(uno)]);
    await selector(uno.name);
    // se guarda justo después de pintarse
    await waitFor(() => expect(stored()).toContain("f1"));
    await act(() => session.logout());
    expect(stored()).toBe("");
  });
});

describe("campana y avatar", () => {
  const bell = (name: string) => header().findByRole("button", { name });
  const avatar = () => header().getByRole("button", { name: t.profile });

  test("CA-05 muestra las sin leer y explica dónde revisarlas", async () => {
    await open([list(uno)], "/", { [UNREAD]: [unread(3)] });
    const button = await bell(t.unread(3));
    expect(button.textContent).toBe("3");

    await userEvent.click(button);
    screen.getByText(t.notificationsInApp);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByText(t.notificationsInApp)).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  test("CA-05 sin notificaciones no muestra número y vuelve a consultar al regresar", async () => {
    await open([list(uno), list(uno)], "/", { [UNREAD]: [unread(0), unread(2)] });
    expect((await bell(t.notifications)).textContent).toBe("");
    await returnToTab();
    await bell(t.unread(2));
  });

  test("CA-06 muestra la inicial y el menú lleva a Perfil o cierra la sesión", async () => {
    const { router } = await open([list(uno)], "/", { [PROFILE]: [profile("  élena")] });
    await screen.findByText("É");

    await userEvent.click(avatar());
    screen.getByRole("button", { name: texts.auth.logout });
    const link = screen.getByRole("link", { name: t.profileLink });
    expect(document.activeElement).toBe(link);
    await userEvent.click(link);

    expect(router.state.location.pathname).toBe("/perfil");
    screen.getByRole("heading", { level: 1, name: t.profileLink });
    expect(document.title).toBe(`${t.profileLink} · ${texts.appName}`);
    expect(screen.queryByRole("link", { name: t.profileLink })).toBeNull();
  });

  test("si fallan el contador y el perfil la cabecera sigue funcionando", async () => {
    await open([list(uno)], "/", { [UNREAD]: ["network"], [PROFILE]: ["network"] });
    await selector(uno.name);
    await bell(t.notifications);
    expect(avatar().querySelector("svg")).not.toBeNull();
  });
});

describe("perfil", () => {
  const p = texts.profile;
  const NAME = "/api/me/display-name";
  const main = () => within(screen.getByRole("main"));
  const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
  const input = () =>
    screen.getByRole<HTMLInputElement>("textbox", { name: texts.auth.displayName });
  const saved = (displayName: string): Reply => ({ status: 200, body: { displayName } });
  const sent = (api: ReturnType<typeof fakeApi>) => api.calls.filter((call) => call.path === NAME);

  async function openProfile(routes: Record<string, Reply[]> = {}) {
    const result = await open([list(uno)], "/perfil", { [PROFILE]: [profile("Ana")], ...routes });
    await screen.findByText("ana@example.com");
    return result;
  }
  async function editName(value: string, routes: Record<string, Reply[]> = {}) {
    const result = await openProfile(routes);
    await press(p.editName);
    await userEvent.clear(input());
    if (value) await userEvent.type(input(), value);
    return result;
  }

  test("CA-07 muestra nombre y correo, y permite cerrar sesión", async () => {
    await openProfile();
    main().getByText("Ana");
    await userEvent.click(main().getByRole("button", { name: texts.auth.logout }));
    screen.getByRole("dialog", { name: texts.auth.logoutTitle });
  });

  test("si el perfil no carga ofrece reintentar", async () => {
    await open([list(uno)], "/perfil", { [PROFILE]: ["network", profile("Ana")] });
    await screen.findByText(p.loadError);
    await press(texts.auth.retry);
    await screen.findByText("ana@example.com");
  });

  test("CA-08 guardar un nombre nuevo cambia Perfil y la inicial", async () => {
    const { api } = await editName("  Berta ", { [NAME]: [saved("Berta")] });
    await userEvent.keyboard("{Enter}");

    await main().findByText("Berta");
    within(screen.getByRole("banner")).getByText("B");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(sent(api)).toEqual([{ path: NAME, body: { displayName: "Berta" } }]);
  });

  test("CA-08 sin cambios no envía nada", async () => {
    const { api } = await editName("Ana");
    await press(p.save);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(sent(api)).toEqual([]);
  });

  test("un nombre vacío no se envía y no se puede pasar de 60", async () => {
    const { api } = await editName("   ");
    expect(input().maxLength).toBe(60);
    await press(p.save);
    screen.getByText(texts.auth.errors.nameRequired);
    expect(sent(api)).toEqual([]);
  });

  test("sin conexión avisa y conserva lo escrito", async () => {
    await editName("Berta", { [NAME]: ["network"] });
    await press(p.save);
    expect((await screen.findByRole("alert")).textContent).toBe(texts.auth.errors.offline);
    expect(input().value).toBe("Berta");
  });

  test("mientras se guarda no se envía dos veces", async () => {
    const { api } = await editName("Berta", { [NAME]: ["pending"] });
    await press(p.save);
    await userEvent.type(input(), "{Enter}");
    expect(sent(api)).toHaveLength(1);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: p.saving }).disabled).toBe(true);
  });

  test("cancelar o ir atrás con cambios pide confirmar el descarte", async () => {
    const { router } = await openProfile();
    await act(() => router.navigate("/reportes"));
    await act(() => router.navigate("/perfil"));
    await press(p.editName);
    await userEvent.clear(input());
    await userEvent.type(input(), "Berta");
    await press(texts.auth.cancel);
    screen.getByText(p.discardTitle);
    await press(p.keepEditing);
    expect(input().value).toBe("Berta");

    await act(() => router.navigate(-1));
    screen.getByText(p.discardTitle);
    expect(router.state.location.pathname).toBe("/perfil");
    await press(p.discard);
    expect(screen.queryByRole("dialog")).toBeNull();
    main().getByText("Ana");
  });
});

describe("cambio de contraseña", () => {
  const p = texts.profile;
  const errors = texts.auth.errors;
  const PASSWORD = "/api/me/password";
  const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
  const field = (label: string) =>
    screen.getByLabelText<HTMLInputElement>(label, { selector: "input" });
  const sent = (api: ReturnType<typeof fakeApi>) =>
    api.calls.filter((call) => call.path === PASSWORD);

  async function fill(
    values: { current?: string; next?: string; repeat?: string },
    routes: Record<string, Reply[]> = {},
  ) {
    const result = await open([list(uno)], "/perfil", { [PROFILE]: [profile("Ana")], ...routes });
    await screen.findByText("ana@example.com");
    await press(p.changePassword);
    const { current = "anterior-123", next = " nueva clave ", repeat = next } = values;
    if (current) await userEvent.type(field(p.currentPassword), current);
    if (next) await userEvent.type(field(p.newPassword), next);
    if (repeat) await userEvent.type(field(texts.auth.repeatPassword), repeat);
    return result;
  }

  test("CA-09 envía la nueva sin recortar, avisa y sigue dentro", async () => {
    const { api } = await fill({}, { [PASSWORD]: [{ status: 204 }] });
    await press(p.save);

    await screen.findByText(p.passwordChanged);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(sent(api)).toEqual([
      { path: PASSWORD, body: { currentPassword: "anterior-123", newPassword: " nueva clave " } },
    ]);
    screen.getByRole("heading", { level: 1, name: texts.header.profileLink });
  });

  test("valida los campos antes de enviar y permite verlos", async () => {
    const { api } = await fill({ current: "", next: "corta", repeat: "otra" });
    await press(p.save);
    screen.getByText(errors.passwordRequired);
    screen.getByText(errors.passwordShort);
    screen.getByText(errors.repeatMismatch);
    expect(sent(api)).toEqual([]);
    expect(document.activeElement).toBe(field(p.currentPassword));
    expect(field(p.newPassword).maxLength).toBe(128);

    await press(`${texts.auth.show} ${p.newPassword.toLowerCase()}`);
    expect(field(p.newPassword).type).toBe("text");
  });

  test.each([
    ["CA-10 la actual incorrecta", 401, "IDENTITY.INVALID_CREDENTIALS", p.wrongPassword],
    ["CA-15 una contraseña muy común", 400, "IDENTITY.WEAK_PASSWORD", errors.passwordCommon],
    ["CA-15 demasiados intentos", 429, "HTTP.TOO_MANY_REQUESTS", errors.tooMany],
  ])("%s se indica y conserva lo escrito", async (_, status, code, message) => {
    await fill({}, { [PASSWORD]: [failure(status, code)] });
    await press(p.save);

    await screen.findByText(message);
    expect(field(p.currentPassword).value).toBe("anterior-123");
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  test("el rechazo de la actual desaparece al corregirla", async () => {
    await fill({}, { [PASSWORD]: [failure(401, "IDENTITY.INVALID_CREDENTIALS")] });
    await press(p.save);
    await screen.findByText(p.wrongPassword);
    expect(field(p.currentPassword).getAttribute("aria-invalid")).toBe("true");
    await userEvent.type(field(p.currentPassword), "4");
    expect(screen.queryByText(p.wrongPassword)).toBeNull();
  });
});

describe("cerrar sesión en todos los dispositivos", () => {
  const p = texts.profile;
  const ALL = "/api/auth/logout";
  const WEB = "/api/auth/web/logout";
  const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
  const confirm = () =>
    userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: p.logoutAllConfirm }),
    );

  async function openDialog(routes: Record<string, Reply[]>) {
    const result = await open([list(uno)], "/perfil", { [PROFILE]: [profile("Ana")], ...routes });
    await screen.findByText("ana@example.com");
    await press(p.logoutAll);
    screen.getByRole("dialog", { name: p.logoutAllTitle });
    return result;
  }
  const paths = (api: ReturnType<typeof fakeApi>) =>
    api.calls.map((call) => call.path).filter((path) => path.startsWith("/api/auth/"));

  test("cancelar no cierra nada", async () => {
    const { api } = await openDialog({});
    await press(texts.auth.cancel);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(paths(api)).not.toContain(ALL);
  });

  test("CA-11 y CA-14 cierra todas, retira la cookie, muestra el acceso y no deja datos", async () => {
    const { api } = await openDialog({ [ALL]: [{ status: 204 }] });
    await waitFor(() => expect(stored()).toContain("f1"));

    await confirm();

    await screen.findByRole("heading", { level: 1, name: texts.auth.loginTitle });
    expect(paths(api).slice(-2)).toEqual([ALL, WEB]);
    expect(stored()).toBe("");
    expect(localStorage.length).toBe(0);
    expect(document.body.textContent).not.toContain("ana@example.com");
  });

  test("sin red no cierra nada y lo explica", async () => {
    const { api } = await openDialog({ [ALL]: ["network"] });
    await confirm();
    expect((await screen.findByRole("alert")).textContent).toBe(texts.auth.logoutOffline);
    expect(paths(api)).not.toContain(WEB);
  });

  test("si ya se cerraron todas pero falla la retirada de la cookie, se sale igual", async () => {
    await openDialog({ [ALL]: [{ status: 204 }], [WEB]: ["network"] });
    await confirm();
    await screen.findByRole("heading", { level: 1, name: texts.auth.loginTitle });
  });
});
