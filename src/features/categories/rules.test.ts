import { describe, expect, test } from "vitest";
import { CATEGORY_COLORS } from "./colors";
import { categoryIcons, iconLabels } from "./icons";
import {
  type Category,
  colorOf,
  inDisplayOrder,
  matches,
  moved,
  shortMonth,
  withOrder,
} from "./rules";

const category = (id: string, extra: Partial<Category> = {}): Category => ({
  id,
  type: "EXPENSE",
  name: id,
  status: "ACTIVE",
  displayOrder: 0,
  tags: [],
  ...extra,
});
const tag = (name: string, status: "ACTIVE" | "DEPRECATED" = "ACTIVE") => ({
  id: name,
  name,
  status,
  displayOrder: 0,
});

describe("reglas de categorías", () => {
  test("ordena por posición y conserva el orden recibido en los empates", () => {
    const list = [category("c", { displayOrder: 1 }), category("a"), category("b")];
    expect(inDisplayOrder(list).map((c) => c.id)).toEqual(["a", "b", "c"]);
  });

  test("busca sin distinguir mayúsculas ni acentos, por nombre o etiqueta activa", () => {
    const food = category("1", {
      name: "Alimentación",
      tags: [tag("Café"), tag("Vieja", "DEPRECATED")],
    });
    expect(matches(food, " ALIMENTACION ")).toBe(true);
    expect(matches(food, "cafe")).toBe(true);
    expect(matches(food, "vieja")).toBe(false);
    // la fila de una archivada no muestra etiquetas: se buscan todas
    expect(matches({ ...food, status: "DEPRECATED" }, "vieja")).toBe(true);
  });

  test("el color es el elegido o el de su posición dentro del tipo, contando las archivadas", () => {
    const all = [
      category("g1", { status: "DEPRECATED" }),
      category("i1", { type: "INCOME" }),
      category("g2"),
      category("g3", { color: "teal" }),
      category("g4", { color: "desconocido" }),
    ];
    expect(all.map((c) => colorOf(c, all))).toEqual(["sage", "sage", "amber", "teal", "coral"]);
  });

  test("cada clave de la app tiene icono y hay 16 colores", () => {
    const keys = Object.keys(iconLabels);
    expect(keys).toHaveLength(62);
    expect(keys.filter((key) => !categoryIcons[key]?.startsWith("<"))).toEqual([]);
    expect(CATEGORY_COLORS).toHaveLength(16);
  });

  test("la fecha de archivado se muestra como mes y año", () => {
    expect(shortMonth("2026-09-15T12:00:00.000Z")).toMatch(/sept? 2026/);
  });

  test("al ordenar, las enviadas van primero y el resto conserva su orden detrás", () => {
    const list = ["a", "b", "c", "d"].map((id, displayOrder) => category(id, { displayOrder }));
    expect(inDisplayOrder(withOrder(list, ["c", "a"])).map(({ id }) => id)).toEqual([
      "c",
      "a",
      "b",
      "d",
    ]);
  });

  test("mueve un elemento y se queda dentro de la lista", () => {
    expect(moved(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moved(["a", "b", "c"], 2, -5)).toEqual(["c", "a", "b"]);
  });
});
