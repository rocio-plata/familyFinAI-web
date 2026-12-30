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
    // «Inicio» también las pide, así que hay una respuesta para cada vez
    const all = ok([food, house, old, salary]);
    const { router } = await open("/", [all, all]);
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
      .map((item) => item.querySelector("span")?.textContent);
    expect(tags).toEqual(["Supermercado", "Restaurantes", "Antigua"]);
    detail().getByText(t.tagArchived);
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
    await userEvent.click(screen.getByRole("button", { name: new RegExp(`^${dos.name}`) }));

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
    await userEvent.click(screen.getByRole("button", { name: new RegExp(`^${dos.name}`) }));
    await screen.findByText(t.empty.EXPENSE);
    expect(screen.queryByRole("button", { name: t.create })).toBeNull();
  });
});

describe("archivar, reactivar y eliminar", () => {
  const BASE = "/api/families/f1/categories";
  const all = [food, house, old, salary];
  const done: Reply = { status: 204, body: undefined };
  const archivedFood = { ...food, status: "DEPRECATED", deprecatedAt: "2026-12-29T12:00:00.000Z" };
  const inUse = failure(409, "FINANCIAL_TRACKING.CATEGORY_HAS_ASSOCIATED_ITEMS");
  const dialog = () => within(screen.getByRole("dialog"));
  const confirm = (name: string) => userEvent.click(dialog().getByRole("button", { name }));
  const sent = (api: ReturnType<typeof fakeApi>, at: string) =>
    api.calls.filter((call) => call.path === at);

  async function openAt(id: string, routes: Record<string, Reply[]>, lists = [ok(all)]) {
    const result = await open(`/categorias/${id}`, lists, routes);
    await screen.findByRole("region", { name: t.detailLabel });
    return result;
  }

  test("CA-09 archiva con confirmación y queda en solo lectura", async () => {
    const { api } = await openAt("c1", { [`${BASE}/c1/deprecate`]: [done] }, [
      ok(all),
      ok([archivedFood, house, old, salary]),
    ]);
    await press(t.archive);
    dialog().getByText(t.archiveMessage);
    expect(sent(api, `${BASE}/c1/deprecate`)).toEqual([]);
    await confirm(t.archive);

    await screen.findByRole("button", { name: t.reactivate });
    expect(screen.queryByRole("button", { name: t.edit })).toBeNull();
    expect(screen.queryByRole("button", { name: t.archive })).toBeNull();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  test("CA-09 reactiva y la deja como última de las activas", async () => {
    const back = { ...old, status: "ACTIVE", deprecatedAt: null };
    const { api } = await openAt(
      "c3",
      { [`${BASE}/c3/reactivate`]: [done], [`${BASE}/order`]: [done] },
      [ok(all), ok([food, house, back, salary])],
    );
    await press(t.reactivate);

    await screen.findByRole("button", { name: t.archive });
    expect(sent(api, `${BASE}/order`).map((call) => call.body)).toEqual([
      { orderedCategoryIds: ["c1", "c2", "c3"] },
    ]);
    expect(names()).toEqual(["Alimentación", "Casa", "Cine"]);
  });

  test("CA-09 si no se puede mover al final, lo dice y queda reactivada", async () => {
    const back = { ...old, status: "ACTIVE", deprecatedAt: null };
    await openAt("c3", { [`${BASE}/c3/reactivate`]: [done], [`${BASE}/order`]: ["network"] }, [
      ok(all),
      ok([food, house, back, salary]),
    ]);
    await press(t.reactivate);
    await screen.findByText(t.reactivatedNotMoved);
    await screen.findByRole("button", { name: t.archive });
  });

  test("CA-10 elimina una sin movimientos tras confirmar y vuelve a la lista", async () => {
    const { router } = await openAt("c1", { [`${BASE}/c1`]: [done] }, [
      ok(all),
      ok([house, old, salary]),
    ]);
    await press(t.delete);
    dialog().getByText(t.deleteMessage);
    await confirm(t.delete);

    await waitFor(() => expect(router.state.location.pathname).toBe("/categorias"));
    expect(screen.queryByRole("link", { name: /Alimentación/ })).toBeNull();
    expect(screen.queryByText(t.gone)).toBeNull();
  });

  test("CA-10 con movimientos ofrece archivarla", async () => {
    const { api } = await openAt(
      "c1",
      { [`${BASE}/c1`]: [inUse], [`${BASE}/c1/deprecate`]: [done] },
      [ok(all), ok([archivedFood, house, old, salary])],
    );
    await press(t.delete);
    await confirm(t.delete);
    await screen.findByText(t.inUseOfferArchive);
    await confirm(t.archive);

    await screen.findByRole("button", { name: t.reactivate });
    expect(sent(api, `${BASE}/c1/deprecate`)).toHaveLength(1);
  });

  test("CA-10 una archivada con movimientos solo lo informa", async () => {
    await openAt("c3", { [`${BASE}/c3`]: [inUse] });
    await press(t.delete);
    await confirm(t.delete);
    await screen.findByText(t.inUseArchived);
    expect(
      dialog()
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual([t.understood]);
  });

  test("sin conexión no cambia nada y lo dice", async () => {
    await openAt("c1", { [`${BASE}/c1/deprecate`]: ["network"] });
    await press(t.archive);
    await confirm(t.archive);
    await screen.findByText(texts.auth.errors.offline);
    screen.getByRole("dialog");
  });

  test("CA-13 sin permiso al reactivar pasa a solo lectura", async () => {
    await open("/categorias/c3", [ok(all), ok(all)], {
      "/api/me/families": [ok([uno]), ok([{ ...uno, role: "MEMBER" }])],
      [`${BASE}/c3/reactivate`]: [failure(403, "FAMILY.INSUFFICIENT_ROLE")],
    });
    await screen.findByRole("region", { name: t.detailLabel });
    await press(t.reactivate);
    await screen.findByText(t.notAllowed);
    await waitFor(() => expect(screen.queryByRole("button", { name: t.delete })).toBeNull());
  });
});

describe("etiquetas", () => {
  const BASE = "/api/families/f1/categories";
  const TAGS = `${BASE}/c1/tags`;
  const all = [food, house, old, salary];
  const done: Reply = { status: 204, body: undefined };
  const withTags = (...tags: ReturnType<typeof tag>[]) =>
    ok([{ ...food, tags }, house, old, salary]);
  const [one, two, gone] = [
    tag("Supermercado", 0),
    tag("Restaurantes", 1),
    tag("Antigua", 2, "DEPRECATED"),
  ];
  const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: t.addTag });
  const shown = () =>
    within(screen.getByRole("list", { name: t.tags }))
      .getAllByRole("listitem")
      .map((item) => item.querySelector("span")?.textContent);
  const dialog = () => within(screen.getByRole("dialog"));
  const confirm = (name: string) => userEvent.click(dialog().getByRole("button", { name }));
  const sent = (api: ReturnType<typeof fakeApi>, at: string) =>
    api.calls.filter((call) => call.path === at).map((call) => call.body);

  async function openTags(routes: Record<string, Reply[]>, lists = [ok(all)], id = "c1") {
    const result = await open(`/categorias/${id}`, lists, routes);
    await screen.findByRole("region", { name: t.detailLabel });
    return result;
  }

  test("CA-12 añade una etiqueta y deja el campo listo para otra", async () => {
    const added = tag("Feria", 3);
    const { api } = await openTags({ [TAGS]: [{ status: 201, body: added }] }, [
      ok(all),
      withTags(one, two, gone, added),
    ]);
    expect(field().maxLength).toBe(30);
    await userEvent.type(field(), " Feria ");
    await press(t.addTagButton);

    await waitFor(() =>
      expect(shown()).toEqual(["Supermercado", "Restaurantes", "Feria", "Antigua"]),
    );
    expect(sent(api, TAGS)).toEqual([{ name: "Feria" }]);
    expect(field().value).toBe("");
    expect(document.activeElement).toBe(field());
  });

  test("una repetida o sin conexión conserva lo escrito", async () => {
    await openTags({ [TAGS]: [failure(409, "FINANCIAL_TRACKING.DUPLICATE_TAG_NAME"), "network"] });
    await userEvent.type(field(), "Supermercado");
    await press(t.addTagButton);
    await screen.findByText(t.duplicateTag);
    await press(t.addTagButton);
    await screen.findByText(texts.auth.errors.offline);
    expect(field().value).toBe("Supermercado");
  });

  test("CA-12 renombra una etiqueta", async () => {
    const renamed = { ...one, name: "Almacén" };
    const { api } = await openTags({ [`${TAGS}/Supermercado`]: [ok(renamed)] }, [
      ok(all),
      withTags(renamed, two, gone),
    ]);
    await press(t.renameTag("Supermercado"));
    const name = dialog().getByRole("textbox", { name: t.tagName });
    await userEvent.clear(name);
    await userEvent.type(name, "Almacén");
    await confirm(texts.profile.save);

    await waitFor(() => expect(shown()).toEqual(["Almacén", "Restaurantes", "Antigua"]));
    expect(sent(api, `${TAGS}/Supermercado`)).toEqual([{ name: "Almacén" }]);
  });

  test("CA-12 archiva una y la reactiva al final de las activas", async () => {
    const archived = { ...one, status: "DEPRECATED" };
    const back = { ...one, displayOrder: 3 };
    const { api } = await openTags(
      {
        [`${TAGS}/Supermercado/deprecate`]: [done],
        [`${TAGS}/Supermercado/reactivate`]: [done],
        [`${TAGS}/order`]: [done],
      },
      [ok(all), withTags(archived, two, gone), withTags(back, two, gone)],
    );
    await press(t.archiveTag("Supermercado"));
    await screen.findByRole("button", { name: t.reactivateTag("Supermercado") });
    expect(shown()).toEqual(["Restaurantes", "Supermercado", "Antigua"]);

    await press(t.reactivateTag("Supermercado"));
    await screen.findByRole("button", { name: t.archiveTag("Supermercado") });
    expect(sent(api, `${TAGS}/order`)).toEqual([
      { orderedTagIds: ["Restaurantes", "Supermercado"] },
    ]);
  });

  test("CA-12 quita una tras confirmar", async () => {
    await openTags({ [`${TAGS}/Supermercado`]: [done] }, [ok(all), withTags(two, gone)]);
    await press(t.removeTag("Supermercado"));
    dialog().getByText(t.removeTagMessage);
    await confirm(t.remove);
    await waitFor(() => expect(shown()).toEqual(["Restaurantes", "Antigua"]));
  });

  test("CA-12 quitar una con movimientos ofrece archivarla", async () => {
    await openTags(
      {
        [`${TAGS}/Supermercado`]: [failure(409, "FINANCIAL_TRACKING.TAG_HAS_ASSOCIATED_ITEMS")],
        [`${TAGS}/Supermercado/deprecate`]: [done],
      },
      [ok(all), withTags({ ...one, status: "DEPRECATED" }, two, gone)],
    );
    await press(t.removeTag("Supermercado"));
    await confirm(t.remove);
    await screen.findByText(t.tagInUseOfferArchive);
    await confirm(t.archive);
    await screen.findByRole("button", { name: t.reactivateTag("Supermercado") });
  });

  test("si la etiqueta ya no existe lo dice y actualiza", async () => {
    await openTags(
      { [`${TAGS}/Supermercado/deprecate`]: [failure(404, "FINANCIAL_TRACKING.TAG_NOT_FOUND")] },
      [ok(all), withTags(two, gone)],
    );
    await press(t.archiveTag("Supermercado"));
    await screen.findByText(t.tagGone);
    await waitFor(() => expect(shown()).toEqual(["Restaurantes", "Antigua"]));
  });

  test("CA-06 un Integrante o una categoría archivada solo las ven", async () => {
    await openTags({}, [ok([{ ...old, tags: [one] }])], "c3");
    expect(shown()).toEqual(["Supermercado"]);
    expect(screen.queryByRole("textbox", { name: t.addTag })).toBeNull();
    expect(screen.queryByRole("button", { name: t.removeTag("Supermercado") })).toBeNull();
  });
});

describe("reordenar", () => {
  const ORDER = "/api/families/f1/categories/order";
  const TAG_ORDER = "/api/families/f1/categories/c1/tags/order";
  const all = [food, house, old, salary];
  const swapped = [{ ...house, displayOrder: 0 }, { ...food, displayOrder: 1 }, old, salary];
  const done: Reply = { status: 204, body: undefined };
  const sorting = (label: string) => within(screen.getByRole("list", { name: label }));
  const order = (label: string) =>
    sorting(label)
      .getAllByRole("listitem")
      .map((item) => item.querySelector("strong")?.textContent);
  const sent = (api: ReturnType<typeof fakeApi>, at: string) =>
    api.calls.filter((call) => call.path === at).map((call) => call.body);

  async function openSorting(routes: Record<string, Reply[]>, lists = [ok(all), ok(swapped)]) {
    const result = await open("/categorias", lists, routes);
    await userEvent.click(await screen.findByRole("button", { name: t.reorder }));
    return result;
  }

  test("CA-11 sube y baja categorías, guarda el orden y conserva el foco", async () => {
    const { api } = await openSorting({ [ORDER]: [done] });
    expect(order(t.reorderLabel)).toEqual(["Alimentación", "Casa"]);
    await press(t.moveDown("Alimentación"));

    expect(order(t.reorderLabel)).toEqual(["Casa", "Alimentación"]);
    await screen.findByText(t.movedTo("Alimentación", 2, 2));
    expect(sent(api, ORDER)).toEqual([{ orderedCategoryIds: ["c2", "c1"] }]);
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: t.moveDown("Alimentación") }),
    );

    await press(t.finishReorder);
    expect(names()).toEqual(["Casa", "Alimentación"]);
  });

  test("en el extremo no envía nada", async () => {
    const { api } = await openSorting({});
    await press(t.moveUp("Alimentación"));
    expect(sent(api, ORDER)).toEqual([]);
  });

  test("si no se puede guardar, vuelve al orden anterior y lo dice", async () => {
    await openSorting({ [ORDER]: ["network"] }, [ok(all), ok(all)]);
    await press(t.moveDown("Alimentación"));
    await screen.findByText(texts.auth.errors.offline);
    expect(order(t.reorderLabel)).toEqual(["Alimentación", "Casa"]);
  });

  test("CA-13 sin permiso sale de reordenar y queda en solo lectura", async () => {
    await open("/categorias", [ok(all), ok(all)], {
      "/api/me/families": [ok([uno]), ok([{ ...uno, role: "MEMBER" }])],
      [ORDER]: [failure(403, "FAMILY.INSUFFICIENT_ROLE")],
    });
    await userEvent.click(await screen.findByRole("button", { name: t.reorder }));
    await press(t.moveDown("Alimentación"));
    await screen.findByText(t.notAllowed);
    await waitFor(() => expect(screen.queryByRole("button", { name: t.reorder })).toBeNull());
    expect(screen.queryByRole("list", { name: t.reorderLabel })).toBeNull();
  });

  test("no se ofrece buscando, con una sola ni a un Integrante", async () => {
    await open();
    await screen.findByRole("button", { name: t.reorder });
    const search = screen.getByRole("searchbox", { name: t.search });
    await userEvent.type(search, "a");
    expect(screen.queryByRole("button", { name: t.reorder })).toBeNull();
    await userEvent.clear(search);
    await press(`${t.types.INCOME} (1)`);
    expect(screen.queryByRole("button", { name: t.reorder })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: new RegExp(uno.name) }));
    await userEvent.click(screen.getByRole("button", { name: new RegExp(`^${dos.name}`) }));
    await screen.findByText(t.empty.INCOME, { exact: false });
    expect(screen.queryByRole("button", { name: t.reorder })).toBeNull();
  });

  test("CA-11 reordena las etiquetas activas", async () => {
    const reordered = {
      ...food,
      tags: [tag("Restaurantes", 0), tag("Supermercado", 1), tag("Antigua", 2, "DEPRECATED")],
    };
    const { api } = await open("/categorias/c1", [ok(all), ok([reordered, house, old, salary])], {
      [TAG_ORDER]: [done],
    });
    await userEvent.click(await screen.findByRole("button", { name: t.reorderTags }));
    await press(t.moveUp("Restaurantes"));

    expect(order(t.reorderTagsLabel)).toEqual(["Restaurantes", "Supermercado"]);
    expect(sent(api, TAG_ORDER)).toEqual([{ orderedTagIds: ["Restaurantes", "Supermercado"] }]);
  });
});

describe("actualización y operaciones en curso", () => {
  test("CA-13 un cambio hecho en la app aparece al volver a la pestaña", async () => {
    await open("/categorias", [ok([food]), ok([food, house])]);
    await screen.findByText("Alimentación");
    expect(screen.queryByText("Casa")).toBeNull();
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await screen.findByText("Casa");
  });

  test("mientras se guarda un cambio no se puede lanzar otro", async () => {
    await open("/categorias/c1", [ok([food, house])], {
      "/api/families/f1/categories/c1/tags/Supermercado/deprecate": ["pending"],
    });
    await screen.findByRole("region", { name: t.detailLabel });
    await press(t.archiveTag("Supermercado"));

    for (const name of [t.edit, t.archive, t.delete, t.renameTag("Restaurantes")]) {
      expect(screen.getByRole<HTMLButtonElement>("button", { name }).disabled).toBe(true);
    }
  });
});
