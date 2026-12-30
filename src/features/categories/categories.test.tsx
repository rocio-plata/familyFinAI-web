import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test } from "vitest";
import { texts } from "../../shared/i18n/es";
import { fakeApi, type Reply, signedIn } from "../../test-api";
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

async function open(at = "/categorias", categories: Reply[] = [ok([food, house, old, salary])]) {
  const api = fakeApi({
    "/api/auth/web/refresh": [signedIn],
    "/api/me/families": [ok([uno, dos])],
    [path("f1")]: categories,
    [path("f2")]: [ok([])],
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
    await screen.findByText(t.empty.INCOME);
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
