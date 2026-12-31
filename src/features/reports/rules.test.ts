import { describe, expect, test } from "vitest";
import { filterOptions, NO_FILTERS, report, trend } from "./rules";

const category = (id: string, name: string, tags: string[] = [], type = "EXPENSE") => ({
  id,
  type: type as "EXPENSE" | "INCOME",
  name,
  status: "ACTIVE" as const,
  displayOrder: 0,
  tags: tags.map((tag) => ({ id: tag, name: tag, status: "ACTIVE" as const, displayOrder: 0 })),
});
const catalog = {
  categories: [
    category("casa", "Casa", ["luz"]),
    category("comida", "Comida", ["super"]),
    category("sueldo", "Sueldo", [], "INCOME"),
  ],
  methods: [{ id: "m1", name: "Efectivo", status: "ACTIVE" as const }],
};
const movement = (
  categoryId: string,
  amount: number,
  extra: { tagId?: string; paymentMethodId?: string; currency?: string } = {},
  type = "EXPENSE",
) => ({
  id: `${categoryId}-${amount}`,
  type: type as "EXPENSE" | "INCOME",
  amount: { amount, currency: extra.currency ?? "CLP" },
  categoryId,
  tagId: extra.tagId,
  paymentMethodId: extra.paymentMethodId,
  title: "x",
  recordedBy: "u1",
  occurredOn: "2026-12-10T12:00:00Z",
  createdAt: "2026-12-10T12:00:00Z",
});
const movements = [
  movement("comida", 200, { tagId: "super", paymentMethodId: "m1" }),
  movement("casa", 100, { tagId: "luz" }),
  movement("borrada", 100),
  movement("sueldo", 900, {}, "INCOME"),
];
const groups = (grouping: "category" | "tag" | "method") =>
  report(movements, catalog, { type: "EXPENSE", grouping, filters: NO_FILTERS }, "CLP")?.groups.map(
    ({ name, categoryName, amount, share }) => [name, categoryName, amount, share],
  );

describe("desglose del mes", () => {
  test("CA-01 por categoría, de mayor a menor y lo que no está en el catálogo aparte", () => {
    expect(groups("category")).toEqual([
      ["Comida", undefined, 200, 50],
      ["Casa", undefined, 100, 25],
      [undefined, undefined, 100, 25],
    ]);
  });

  test("CA-03 en las tres agrupaciones los grupos suman el total", () => {
    for (const grouping of ["category", "tag", "method"] as const) {
      const view = report(
        movements,
        catalog,
        { type: "EXPENSE", grouping, filters: NO_FILTERS },
        "CLP",
      );
      expect(view?.total).toBe(400);
      expect(view?.groups.reduce((sum, { amount }) => sum + amount, 0)).toBe(400);
    }
  });

  test("CA-03 etiquetas con su categoría y «Sin etiqueta» y «Sin medio de pago»", () => {
    expect(groups("tag")).toEqual([
      ["super", "Comida", 200, 50],
      ["luz", "Casa", 100, 25],
      [undefined, undefined, 100, 25],
    ]);
    expect(groups("method")).toEqual([
      ["Efectivo", undefined, 200, 50],
      [undefined, undefined, 200, 50],
    ]);
  });

  test("con dos monedas no se suma", () => {
    const mixed = [movement("casa", 1), movement("casa", 2, { currency: "USD" })];
    expect(
      report(mixed, catalog, { type: "EXPENSE", grouping: "category", filters: NO_FILTERS }, "CLP"),
    ).toBeUndefined();
  });
});

describe("filtros", () => {
  const filtered = (filters: Partial<typeof NO_FILTERS>) =>
    report(
      movements,
      catalog,
      { type: "EXPENSE", grouping: "category", filters: { ...NO_FILTERS, ...filters } },
      "CLP",
    );

  test("CA-04 dentro de un filtro basta uno; entre filtros, todos", () => {
    expect(filtered({ categories: ["casa", "comida"] })?.total).toBe(300);
    expect(filtered({ categories: ["casa", "comida"], methods: ["m1"] })?.total).toBe(200);
    expect(filtered({ tags: ["ninguno"] })?.total).toBe(100);
    expect(filtered({ methods: ["ninguno"] })?.total).toBe(200);
  });

  test("distingue un mes vacío de un filtro sin coincidencias", () => {
    const none = filtered({ categories: ["casa"], methods: ["m1"] });
    expect(none?.groups).toEqual([]);
    expect(none?.filteredOut).toBe(true);
    expect(
      report([], catalog, { type: "EXPENSE", grouping: "tag", filters: NO_FILTERS }, "CLP"),
    ).toMatchObject({ filteredOut: false });
  });

  test("ofrece lo del tipo, las etiquetas de lo elegido y lo archivado solo si se usa", () => {
    const old = { ...category("vieja", "Vieja"), status: "DEPRECATED" as const };
    const all = { ...catalog, categories: [old, ...catalog.categories] };
    const options = (categories: string[], shown = movements) =>
      filterOptions("EXPENSE", { ...NO_FILTERS, categories }, all, shown);
    expect(options([]).categories.map(({ id }) => id)).toEqual(["casa", "comida"]);
    expect(options([], [movement("vieja", 1)]).categories.at(-1)).toMatchObject({
      id: "vieja",
      archived: true,
    });
    expect(options(["casa"]).tags.map(({ id }) => id)).toEqual(["luz", "ninguno"]);
    expect(options([]).methods.map(({ id }) => id)).toEqual(["m1", "ninguno"]);
  });
});

describe("comparación y serie", () => {
  const query = { type: "EXPENSE" as const, grouping: "category" as const, filters: NO_FILTERS };
  const on = (date: string, categoryId: string, amount: number) => ({
    ...movement(categoryId, amount),
    occurredOn: `${date}T12:00:00`,
  });
  const today = new Date(2026, 11, 15);

  test("CA-06 ambos montos, diferencia y porcentaje, también de grupos de un solo mes", () => {
    const view = report([on("2026-11-03", "comida", 150)], catalog, query, "CLP", {
      month: "2026-11",
      comparedMonth: "2026-10",
      compared: [on("2026-10-20", "comida", 100), on("2026-10-02", "casa", 80)],
      today,
    });
    expect(view?.comparison).toMatchObject({
      lastDay: undefined,
      difference: -30,
      outcome: "good",
    });
    expect(view?.groups.map(({ name, amount, comparison }) => [name, amount, comparison])).toEqual([
      ["Comida", 150, { compared: 100, difference: 50, percent: 50, outcome: "bad" }],
      ["Casa", 0, { compared: 80, difference: -80, percent: -100, outcome: "good" }],
    ]);
  });

  test("CA-06 con el mes en curso los dos se cortan en el día de hoy", () => {
    const view = report(
      [on("2026-12-10", "comida", 100), on("2026-12-20", "comida", 999)],
      catalog,
      query,
      "CLP",
      {
        month: "2026-12",
        comparedMonth: "2026-11",
        compared: [on("2026-11-25", "comida", 500)],
        today,
      },
    );
    expect(view?.total).toBe(1099);
    expect(view?.comparison).toMatchObject({
      lastDay: 15,
      compared: 0,
      difference: 100,
      percent: undefined,
      outcome: "bad",
    });
  });

  test("CA-07 un mes sin movimientos es cero y el actual es parcial", () => {
    const months = ["2026-10", "2026-11", "2026-12"];
    const list = [on("2026-10-05", "comida", 10), on("2026-12-05", "casa", 30)];
    expect(trend(months, list, query, "CLP", today)).toEqual([
      { month: "2026-10", amount: 10, partial: false },
      { month: "2026-11", amount: 0, partial: false },
      { month: "2026-12", amount: 30, partial: true },
    ]);
    const mixed = [movement("casa", 1, { currency: "USD" })];
    expect(trend(["2026-12"], mixed, query, "CLP", today)[0]?.amount).toBeUndefined();
  });
});
