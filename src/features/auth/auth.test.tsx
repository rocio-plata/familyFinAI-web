import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn, signedOut } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "./session";

const t = texts.auth;
const LOGIN = "/api/auth/web/login";
const REGISTER = "/api/auth/web/register";
const REFRESH = "/api/auth/web/refresh";

function open(path: string, routes: Record<string, Reply[]> = {}) {
  const api = fakeApi({ [REFRESH]: [signedOut], ...routes });
  const session = createSession(api);
  void session.start();
  renderApp(session, path);
  return api;
}

const heading = (name: string) => screen.findByRole("heading", { level: 1, name });
const field = (label: string) =>
  screen.getByLabelText<HTMLInputElement>(label, { selector: "input" });
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const type = (label: string, value: string) => userEvent.type(field(label), value);

async function fillLogin(email = "ana@example.com", password = "secreta12") {
  await type(t.email, email);
  await type(t.password, password);
}

async function fillRegister() {
  await type(t.displayName, "  Ana  ");
  await fillLogin(" ana@example.com ");
  await type(t.repeatPassword, "secreta12");
}

describe("acceso", () => {
  test("CA-01 sin sesión muestra el acceso vacío y el enlace para crear cuenta", async () => {
    open("/");

    await heading(t.loginTitle);
    expect(field(t.email).value).toBe("");
    expect(field(t.password).value).toBe("");
    expect(screen.getByLabelText<HTMLInputElement>(t.remember).checked).toBe(true);
    screen.getByRole("link", { name: t.toRegister.link });
    expect(screen.queryByRole("navigation")).toBeNull();
    // el título se pone en un efecto, que puede ir después de pintar el encabezado
    await waitFor(() => expect(document.title).toBe(`${t.loginTitle} · ${texts.appName}`));
  });

  test("CA-02 al entrar muestra Inicio y envía la elección de la casilla", async () => {
    const api = open("/iniciar-sesion", { [LOGIN]: [signedIn] });
    await heading(t.loginTitle);
    await fillLogin();
    await userEvent.click(screen.getByLabelText(t.remember));

    await userEvent.keyboard("{Tab}");
    await press(t.loginSubmit);

    await heading(texts.sections.home);
    expect(api.calls.at(-1)).toEqual({
      path: LOGIN,
      body: { email: "ana@example.com", password: "secreta12", remember: false },
    });
  });

  test("CA-03 al registrarse envía los datos sin espacios sobrantes y entra", async () => {
    const api = open("/crear-cuenta", {
      [REGISTER]: [{ status: 201, body: { userId: "u1", accessToken: "a1" } }],
    });
    await heading(t.registerTitle);
    await fillRegister();

    await press(t.registerSubmit);

    await heading(texts.sections.home);
    expect(api.calls.at(-1)?.body).toEqual({
      displayName: "Ana",
      email: "ana@example.com",
      password: "secreta12",
      remember: true,
    });
  });

  test("CA-04 muestra los errores, enfoca el primero y no envía nada", async () => {
    const api = open("/crear-cuenta");
    await heading(t.registerTitle);

    await press(t.registerSubmit);

    for (const message of [
      t.errors.nameRequired,
      t.errors.emailRequired,
      t.errors.passwordShort,
      t.errors.repeatMismatch,
    ]) {
      screen.getByText(message);
    }
    expect(document.activeElement).toBe(field(t.displayName));
    expect(api.calls).toHaveLength(1);
  });

  test("CA-04 el error aparece al salir del campo y desaparece al corregirlo", async () => {
    open("/iniciar-sesion");
    await heading(t.loginTitle);

    await type(t.email, "ana@");
    expect(screen.queryByText(t.errors.emailInvalid)).toBeNull();
    await userEvent.tab();
    screen.getByText(t.errors.emailInvalid);
    expect(field(t.email).getAttribute("aria-invalid")).toBe("true");
    await type(t.email, "example.com");

    expect(screen.queryByText(t.errors.emailInvalid)).toBeNull();
  });

  test("CA-05 con datos incorrectos no indica cuál falla", async () => {
    open("/iniciar-sesion", { [LOGIN]: [failure(401, "IDENTITY.INVALID_CREDENTIALS")] });
    await heading(t.loginTitle);
    await fillLogin();

    await press(t.loginSubmit);

    expect((await screen.findByRole("alert")).textContent).toBe(t.errors.credentials);
    expect(field(t.email).getAttribute("aria-invalid")).toBe("false");
    expect(field(t.password).getAttribute("aria-invalid")).toBe("false");
  });

  test("tras demasiados intentos lo explica y no ofrece reintentar", async () => {
    open("/iniciar-sesion", { [LOGIN]: [failure(429, "HTTP.TOO_MANY_REQUESTS")] });
    await heading(t.loginTitle);
    await fillLogin();

    await press(t.loginSubmit);

    expect((await screen.findByRole("alert")).textContent).toBe(t.errors.tooMany);
    expect(screen.queryByRole("button", { name: t.retry })).toBeNull();
  });

  test("una contraseña demasiado común pide elegir otra", async () => {
    open("/crear-cuenta", { [REGISTER]: [failure(400, "IDENTITY.WEAK_PASSWORD")] });
    await heading(t.registerTitle);
    await fillRegister();

    await press(t.registerSubmit);

    expect((await screen.findByRole("alert")).textContent).toBe(t.errors.passwordCommon);
  });

  test("CA-06 con un correo registrado muestra el mensaje neutro", async () => {
    open("/crear-cuenta", { [REGISTER]: [failure(409, "IDENTITY.EMAIL_ALREADY_REGISTERED")] });
    await heading(t.registerTitle);
    await fillRegister();

    await press(t.registerSubmit);

    expect((await screen.findByRole("alert")).textContent).toBe(t.errors.emailTaken);
    expect(field(t.email).getAttribute("aria-invalid")).toBe("false");
  });

  test("sin red conserva lo escrito y permite reintentar", async () => {
    open("/iniciar-sesion", { [LOGIN]: ["network", signedIn] });
    await heading(t.loginTitle);
    await fillLogin();
    await press(t.loginSubmit);
    expect((await screen.findByRole("alert")).textContent).toContain(t.errors.offline);
    expect(field(t.email).value).toBe("ana@example.com");

    await press(t.retry);

    await heading(texts.sections.home);
  });

  test("no admite un segundo envío mientras hay uno en curso", async () => {
    const api = open("/iniciar-sesion", { [LOGIN]: ["pending"] });
    await heading(t.loginTitle);
    await fillLogin();

    await press(t.loginSubmit);
    await userEvent.type(field(t.password), "{Enter}");

    expect(screen.getByRole("button", { name: t.loginBusy }).matches(":disabled")).toBe(true);
    expect(api.calls.filter((call) => call.path === LOGIN)).toHaveLength(1);
  });

  test("la contraseña está oculta y se puede mostrar", async () => {
    open("/iniciar-sesion");
    await heading(t.loginTitle);
    expect(field(t.password).type).toBe("password");

    await press(`${t.show} ${t.password.toLowerCase()}`);

    expect(field(t.password).type).toBe("text");
  });

  test("CA-07 pide entrar y después muestra la sección pedida, también tras registrarse", async () => {
    open("/reportes", { [REGISTER]: [signedIn] });
    await heading(t.loginTitle);
    await userEvent.click(screen.getByRole("link", { name: t.toRegister.link }));
    await fillRegister();

    await press(t.registerSubmit);

    await heading(texts.sections.reports);
  });

  test("con sesión, las pantallas de acceso llevan a Inicio", async () => {
    open("/iniciar-sesion", { [REFRESH]: [signedIn] });

    await heading(texts.sections.home);
  });

  test("con la sesión revocada explica el motivo", async () => {
    open("/", { [REFRESH]: [failure(401, "AUTH.POSSIBLE_TOKEN_THEFT")] });

    await heading(t.loginTitle);
    screen.getByText(t.ended.security);
  });

  test("si no se puede comprobar la sesión, permite reintentar", async () => {
    open("/", { [REFRESH]: ["network", signedIn] });
    await screen.findByText(t.errors.offline);

    await press(t.retry);

    await heading(texts.sections.home);
  });
});

describe("cierre de sesión", () => {
  const LOGOUT = "/api/auth/web/logout";

  async function openDialog(routes: Record<string, Reply[]>) {
    const api = open("/reportes", { [REFRESH]: [signedIn], ...routes });
    await heading(texts.sections.reports);
    await press(texts.header.profile);
    await press(t.logout);
    screen.getByRole("dialog", { name: t.logoutTitle });
    return api;
  }
  const confirm = () =>
    userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: t.logout }));

  test("CA-11 pide confirmación y cancelar no cierra nada", async () => {
    const api = await openDialog({});

    await press(t.cancel);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.calls.some((call) => call.path === LOGOUT)).toBe(false);
  });

  test("CA-11 al confirmar vuelve al acceso y después lleva a Inicio", async () => {
    await openDialog({ [LOGOUT]: [{ status: 204 }], [LOGIN]: [signedIn] });
    localStorage.setItem("familyfin-dismissed-proposals", "{}");

    await confirm();

    await heading(t.loginTitle);
    await fillLogin();
    await press(t.loginSubmit);
    await heading(texts.sections.home);
    // los descartes de propuestas no sobreviven a la sesión
    expect(localStorage.getItem("familyfin-dismissed-proposals")).toBeNull();
  });

  test("sin red explica por qué no se cerró y sigue dentro", async () => {
    await openDialog({ [LOGOUT]: ["network"] });

    await confirm();

    expect((await screen.findByRole("alert")).textContent).toBe(t.logoutOffline);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(texts.sections.reports);
  });
});
