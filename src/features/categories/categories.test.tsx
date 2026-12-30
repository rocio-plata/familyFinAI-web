import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { failure, fakeApi, type Reply, signedIn } from "../../test-api";
import { renderApp } from "../../test-render";
import { createSession } from "../auth/session";

const t = texts.categories;
const path = (family: string) => `/api/families/${family}/categories?includeDeprecated=true`;
const uno = { familyId: "f1", name: "Familia Uno", role: "OWNER" };
const dos = { familyId: "f2", name: "Familia Dos", role: "MEMBER" };
const ok = (body: unknown): Reply => ({ status: 200, body });
const tag = (name: string, displayOrder: number, status = "ACTIVE") => ({
  id: name,
  name,
  status,
  displayOrder,
});
const food = {
  id: "c1",
  type: "EXPENSE",
  name: "Alimentación",
  icon: "restaurant",
  color: "teal",
  status: "ACTIVE",
  displayOrder: 0,
  tags: [tag("Restaurantes", 1), tag("Supermercado", 0), tag("Antigua", 2, "DEPRECATED")],
};
const house = {
  id: "c2",
  type: "EXPENSE",
  name: "Casa",
  status: "ACTIVE",
  displayOrder: 1,
  tags: [],
};
const old = {
  id: "c3",
  type: "EXPENSE",
  name: "Cine",
  status: "DEPRECATED",
  deprecatedAt: "2026-09-15T12:00:00.000Z",
  displayOrder: 2,
  tags: [],
};
const salary = {
  id: "c4",
  type: "INCOME",
  name: "Salario",
  status: "ACTIVE",
  displayOrder: 0,
  tags: [],
};

beforeEach(() => sessionStorage.clear());

async function open(
  at = "/categorias",
  categories: Reply[] = [ok([food, house, old, salary])],
  routes: Record<string, Reply[]> = {},
) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [ok([uno, dos])],
    [path("f1")]: categories,
    [path("f2")]: [ok([])],
    ...routes,
  });
  const session = createSession(api);
  await session.start();
  return { router: renderApp(session, at), api };
}

const main = () => within(screen.getByRole("main"));
const list = () => within(screen.getByRole("list", { name: t.listLabel }));
const names = () =>
  list()
    .getAllByRole("link")
    .map((link) => link.querySelector("strong")?.textContent);
const press = (name: string | RegExp) => userEvent.click(screen.getByRole("button", { name }));
const detail = () => within(screen.getByRole("region", { name: t.detailLabel }));

describe("lista de categorías", () => {
  test("CA-01 se llega desde el menú, con el nombre de la familia", async () => {
    const { router } = await open("/");
    await userEvent.click(
      within(screen.getByRole("navigation")).getByRole("link", { name: texts.sections.categories }),
    );
    expect(router.state.location.pathname).toBe("/categorias");
    await main().findByText("Alimentación");
    main().getByRole("heading", { level: 1, name: texts.sections.categories });
    main().getByText(uno.name);
    expect(document.title).toBe(`${texts.sections.categories} · ${texts.appName}`);
  });

  test("CA-02 separa gastos e ingresos con su cantidad y las etiquetas en orden", async () => {
    await open();
    await main().findByText("Alimentación");
    expect(names()).toEqual(["Alimentación", "Casa"]);
    list().getByText("Supermercado · Restaurantes");

    await press(`${t.types.INCOME} (1)`);
    expect(names()).toEqual(["Salario"]);
    screen.getByRole("button", { name: `${t.types.EXPENSE} (2)`, pressed: false });
  });

  test("CA-03 las archivadas van aparte, con su fecha", async () => {
    await open();
    await main().findByText("Alimentación");
    await userEvent.click(screen.getByText(`${t.archivedTitle} (1)`));
    const archived = within(screen.getByRole("list", { name: t.archivedTitle }));
    archived.getByRole("link", { name: /Cine.*Archivada en sept? 2026/ });
  });

  test("CA-04 el buscador filtra por nombre o etiqueta", async () => {
    await open();
    await main().findByText("Alimentación");
    const search = screen.getByRole("searchbox", { name: t.search });
    await userEvent.type(search, "super");
    expect(names()).toEqual(["Alimentación"]);
    await userEvent.clear(search);
    await userEvent.type(search, "zzz");
    screen.getByText(t.noResults);
  });

  test("sin categorías de un tipo lo dice, y si falla ofrece reintentar", async () => {
    await open("/categorias?tipo=ingresos", ["network", ok([food])]);
    await screen.findByText(t.loadError);
    await press(texts.auth.retry);
    await screen.findByText(t.empty.INCOME, { exact: false });
  });
});

describe("detalle de una categoría", () => {
  test("CA-05 elegirla muestra su detalle y atrás vuelve a la lista", async () => {
    const { router } = await open();
    await userEvent.click(await screen.findByRole("link", { name: /Alimentación/ }));

    expect(router.state.location.pathname).toBe("/categorias/c1");
    detail().getByRole("heading", { level: 2, name: "Alimentación" });
    detail().getByText("Restaurante");
    detail().getByText("Turquesa");
    const tags = detail()
      .getAllByRole("listitem")
      .map((item) => item.textContent);
    expect(tags).toEqual(["Supermercado", "Restaurantes", `Antigua${t.tagArchived}`]);
    expect(screen.getByRole("link", { name: /Alimentación/ }).getAttribute("aria-current")).toBe(
      "page",
    );

    await act(() => router.navigate(-1));
    expect(screen.queryByRole("region", { name: t.detailLabel })).toBeNull();
  });

  test("CA-05 la dirección de una archivada de ingresos o gastos muestra su tipo", async () => {
    await open("/categorias/c4");
    await screen.findByRole("region", { name: t.detailLabel });
    screen.getByRole("button", { name: `${t.types.INCOME} (1)`, pressed: true });
  });

  test("una categoría que no es de la familia activa lleva a la lista con aviso", async () => {
    const { router } = await open("/categorias/c1");
    await screen.findByRole("region", { name: t.detailLabel });

    await userEvent.click(screen.getByRole("button", { name: new RegExp(`${uno.name}`) }));
    await userEvent.click(screen.getByRole("button", { name: new RegExp(dos.name) }));

    await screen.findByText(t.gone);
    expect(router.state.location.pathname).toBe("/categorias");
    screen.getByText(t.empty.EXPENSE);
  });
});

describe("crear y editar", () => {
  const CREATE = "/api/families/f1/categories";
  const UPDATE = "/api/families/f1/categories/c1";
  const all = [food, house, old, salary];
  const trips = {
    id: "c9",
    type: "INCOME",
    name: "Viajes",
    icon: "flight",
    color: null,
    status: "ACTIVE",
    displayOrder: 1,
  };
  const name = () => screen.getByRole<HTMLInputElement>("textbox", { name: t.name });
  const radio = (label: string) => screen.getByRole<HTMLInputElement>("radio", { name: label });
  const writes = (api: ReturnType<typeof fakeApi>, at: string) =>
    api.calls.filter((call) => call.path === at).map((call) => call.body);

  async function openNew(routes: Record<string, Reply[]> = {}, lists = [ok(all)]) {
    const result = await open("/categorias", lists, routes);
    await userEvent.click(await screen.findByRole("button", { name: t.create }));
    return result;
  }
  async function openEdit(routes: Record<string, Reply[]> = {}, lists = [ok(all)]) {
    const result = await open("/categorias/c1", lists, routes);
    await screen.findByRole("region", { name: t.detailLabel });
    await press(t.edit);
    return result;
  }

  test("CA-07 crea con el tipo de la pestaña, que se puede cambiar, y muestra la nueva", async () => {
    const { api, router } = await openNew({ [CREATE]: [{ status: 201, body: trips }] }, [
      ok(all),
      ok([...all, { ...trips, tags: [] }]),
    ]);
    expect(radio(t.types.EXPENSE).checked).toBe(true);
    await userEvent.click(radio(t.types.INCOME));
    await userEvent.type(name(), "  Viajes ");
    screen.getByText("9 / 50");
    await userEvent.click(radio("Avión"));
    await press(texts.profile.save);

    await screen.findByRole("region", { name: t.detailLabel });
    detail().getByRole("heading", { level: 2, name: "Viajes" });
    expect(router.state.location.pathname).toBe("/categorias/c9");
    expect(writes(api, CREATE)).toEqual([{ type: "INCOME", name: "Viajes", icon: "flight" }]);
    screen.getByRole("button", { name: `${t.types.INCOME} (2)`, pressed: true });
  });

  test("sin nombre no se envía y no admite más de 50", async () => {
    const { api } = await openNew();
    expect(name().maxLength).toBe(50);
    await userEvent.type(name(), "   ");
    await press(texts.profile.save);
    screen.getByText(t.nameRequired);
    expect(writes(api, CREATE)).toEqual([]);
  });

  test("un nombre repetido se indica junto al campo y conserva lo escrito", async () => {
    await openNew({ [CREATE]: [failure(409, "FINANCIAL_TRACKING.DUPLICATE_CATEGORY_NAME")] });
    await userEvent.type(name(), "Casa");
    await press(texts.profile.save);
    await screen.findByText(t.duplicateName);
    expect(name().value).toBe("Casa");
    expect(name().getAttribute("aria-invalid")).toBe("true");
  });

  test("CA-08 cambia nombre, quita el icono y elige color; solo envía lo cambiado", async () => {
    const changed = { ...food, name: "Comida", icon: null, color: "coral" };
    const { api } = await openEdit({ [UPDATE]: [ok(changed)] }, [
      ok(all),
      ok([changed, house, old, salary]),
    ]);
    expect(screen.queryByRole("radio", { name: t.types.INCOME })).toBeNull();
    await userEvent.clear(name());
    await userEvent.type(name(), "Comida");
    await userEvent.click(radio(t.noIcon));
    await userEvent.click(radio("Coral"));
    await press(texts.profile.save);

    await screen.findByRole("heading", { level: 2, name: "Comida" });
    detail().getByText(t.genericIcon);
    detail().getByText("Coral");
    expect(writes(api, UPDATE)).toEqual([{ newName: "Comida", newIcon: null, newColor: "coral" }]);
  });

  test("guardar sin cambios no envía nada", async () => {
    const { api } = await openEdit();
    await press(texts.profile.save);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(writes(api, UPDATE)).toEqual([]);
  });

  test("CA-13 sin permiso avisa, actualiza el rol y queda en solo lectura", async () => {
    await open("/categorias/c1", [ok(all), ok(all)], {
      "/api/me/families": [ok([uno]), ok([{ ...uno, role: "MEMBER" }])],
      [UPDATE]: [failure(403, "FAMILY.INSUFFICIENT_ROLE")],
    });
    await screen.findByRole("region", { name: t.detailLabel });
    await press(t.edit);
    await userEvent.type(name(), "!");
    await press(texts.profile.save);

    await screen.findByText(t.notAllowed);
    await waitFor(() => expect(screen.queryByRole("button", { name: t.edit })).toBeNull());
    expect(screen.queryByRole("button", { name: t.create })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("si ya no existe avisa y vuelve a la lista actualizada", async () => {
    const { router } = await openEdit(
      { [UPDATE]: [failure(404, "FINANCIAL_TRACKING.CATEGORY_NOT_FOUND")] },
      [ok(all), ok([house, old, salary])],
    );
    await userEvent.type(name(), "!");
    await press(texts.profile.save);
    await screen.findByText(t.gone);
    expect(router.state.location.pathname).toBe("/categorias");
  });

  test("CA-06 un Integrante no ve acciones, tampoco una archivada como Propietario", async () => {
    await open("/categorias/c3");
    await screen.findByRole("region", { name: t.detailLabel });
    expect(screen.queryByRole("button", { name: t.edit })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: new RegExp(uno.name) }));
    await userEvent.click(screen.getByRole("button", { name: new RegExp(dos.name) }));
    await screen.findByText(t.empty.EXPENSE);
    expect(screen.queryByRole("button", { name: t.create })).toBeNull();
  });
});
