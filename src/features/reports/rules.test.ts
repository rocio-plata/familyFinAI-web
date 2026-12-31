import { describe, expect, test } from "vitest";
import { report } from "./rules";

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
  report(movements, catalog, { type: "EXPENSE", grouping }, "CLP")?.groups.map(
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
      const view = report(movements, catalog, { type: "EXPENSE", grouping }, "CLP");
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
      report(mixed, catalog, { type: "EXPENSE", grouping: "category" }, "CLP"),
    ).toBeUndefined();
  });
});
