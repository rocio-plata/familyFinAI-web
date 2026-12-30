import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";
import { nameError } from "./rules";

const t = texts.family;
const uno = { familyId: "f1", name: "Familia Uno", role: "OWNER", memberCount: 1 };
const dos = { familyId: "f2", name: "Familia Dos", role: "MEMBER", memberCount: 3 };
const ok = (body: unknown): Reply => ({ status: 200, body });

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});

async function open(
  families: Reply[],
  routes: Record<string, Reply[]> = {},
  at = "/medios-de-pago",
) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": families,
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  return { router: renderApp(session, at), api };
}

const header = () => within(screen.getByRole("banner"));
const openSelector = async (name = uno.name) =>
  userEvent.click(await header().findByRole("button", { name: new RegExp(name) }));
const list = () => within(screen.getByRole("list", { name: texts.header.families }));
const names = () =>
  list()
    .getAllByRole("listitem")
    .map((item) => item.querySelector("strong")?.textContent);
const bodies = (api: ReturnType<typeof fakeApi>, path: string) =>
  api.calls.filter((call) => call.path === path && call.body).map((call) => call.body);
const dialog = () => within(screen.getByRole("dialog"));
const nameField = () => dialog().getByRole<HTMLInputElement>("textbox", { name: t.name });

describe("nombre de la familia", () => {
  test("obligatorio, sin emojis y distinto del de las demás", () => {
    expect(nameError("  ", [])).toBe(t.nameRequired);
    expect(nameError("Casa 🏠", [])).toBe(t.nameEmoji);
    expect(nameError(" familia uno ", ["Familia Uno"])).toBe(t.nameTaken);
    expect(nameError("x".repeat(61), [])).toBe(t.nameTooLong);
    expect(nameError("Los Ñandú #2", ["Familia Uno"])).toBeUndefined();
  });
});

describe("selector de familias", () => {
  test("CA-01 con una sola familia muestra sus datos y opciones", async () => {
    await open([ok([uno])]);
    await openSelector();
    list().getByText(`${texts.header.roles.OWNER} · ${t.members(1)}`);
    screen.getByRole("button", { name: t.create });
    expect(screen.queryByRole("button", { name: t.moveDown(uno.name) })).toBeNull();
    await userEvent.click(header().getByRole("link", { name: t.mine }));
    await screen.findByRole("heading", { level: 1, name: t.mine });
  });

  test("CA-02 sube y baja familias sin cambiar la activa", async () => {
    const { api } = await open([ok([uno, dos])], {
      "/api/me/families/order": [{ status: 204 }],
    });
    await openSelector();
    await userEvent.click(screen.getByRole("button", { name: t.moveUp(dos.name) }));
    await waitFor(() => expect(names()).toEqual([dos.name, uno.name]));
    expect(bodies(api, "/api/me/families/order")).toEqual([{ orderedFamilyIds: ["f2", "f1"] }]);
    header().getByRole("button", { name: new RegExp(`${texts.header.activeFamily}.*${uno.name}`) });
  });

  test("si no se puede guardar el orden, vuelve el anterior y se dice", async () => {
    await open([ok([uno, dos]), ok([uno, dos])], { "/api/me/families/order": ["network"] });
    await openSelector();
    await userEvent.click(screen.getByRole("button", { name: t.moveUp(dos.name) }));
    await screen.findByText(texts.auth.errors.offline);
    await waitFor(() => expect(names()).toEqual([uno.name, dos.name]));
  });
});

describe("crear familia", () => {
  const made = { id: "f9", name: "Casa", defaultCurrency: "CLP" };
  const casa = { familyId: "f9", name: "Casa", role: "OWNER", memberCount: 1 };
  const start = async () => {
    await openSelector();
    await userEvent.click(screen.getByRole("button", { name: t.create }));
  };
  const submit = () => userEvent.click(dialog().getByRole("button", { name: t.createSubmit }));

  test("CA-03 queda activa y se abre «Mi familia»", async () => {
    const { router, api } = await open([ok([uno]), ok([uno, casa])], {
      "/api/families": [{ status: 201, body: made }],
    });
    await start();
    await userEvent.type(nameField(), "  Casa ");
    await submit();
    await waitFor(() => expect(router.state.location.pathname).toBe("/familia"));
    await header().findByRole("button", { name: /Casa/ });
    expect(bodies(api, "/api/families")).toEqual([{ name: "Casa" }]);
    expect(screen.queryByText(texts.header.familyGone, { exact: false })).toBeNull();
  });

  test("desde «Inicio» con un tipo elegido también lleva a «Mi familia»", async () => {
    const { router } = await open(
      [ok([uno]), ok([uno, casa])],
      { "/api/families": [{ status: 201, body: made }] },
      "/?tipo=ingresos",
    );
    await start();
    await userEvent.type(nameField(), "Casa");
    await submit();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(router.state.location.pathname).toBe("/familia"));
  });

  test("un nombre repetido se avisa junto al campo y no se envía", async () => {
    const { api } = await open([ok([uno])]);
    await start();
    await userEvent.type(nameField(), "familia uno");
    await submit();
    dialog().getByText(t.nameTaken);
    expect(bodies(api, "/api/families")).toEqual([]);
  });

  test("si no hay respuesta, comprueba antes de repetir el alta", async () => {
    const { api } = await open([ok([uno]), ok([uno, casa]), ok([uno, casa])], {
      "/api/families": ["network"],
    });
    await start();
    await userEvent.type(nameField(), "Casa");
    await submit();
    await dialog().findByText(texts.auth.errors.offline);
    await submit();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await header().findByRole("button", { name: /Casa/ });
    expect(bodies(api, "/api/families")).toHaveLength(1);
  });

  test("CA-13 sin familias se puede crear una", async () => {
    await open([ok([]), ok([casa])], { "/api/families": [{ status: 201, body: made }] });
    await userEvent.click(await screen.findByRole("button", { name: t.create }));
    await userEvent.type(nameField(), "Casa");
    await submit();
    await header().findByRole("button", { name: /Casa/ });
  });
});
