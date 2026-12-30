import { describe, expect, test } from "vitest";
import type { Category } from "../categories/rules";
import type { Movement } from "../movements/rules";
import { categoryCards, comparison, methodCards, monthTotals, percentOf } from "./rules";

const at = (day: number, month = 12) => new Date(2026, month - 1, day, 12).toISOString();
const movement = (amount: number, over: Partial<Movement> = {}): Movement => ({
  id: `${amount}`,
  type: "EXPENSE",
  amount: { amount, currency: "CLP" },
  categoryId: "a",
  title: "x",
  recordedBy: "u1",
  occurredOn: at(1),
  createdAt: at(1),
  ...over,
});
const income = (amount: number, over: Partial<Movement> = {}) =>
  movement(amount, { type: "INCOME", ...over });
const category = (id: string, displayOrder: number, over: Partial<Category> = {}): Category => ({
  id,
  type: "EXPENSE",
  name: id,
  status: "ACTIVE",
  displayOrder,
  tags: [],
  ...over,
});

describe("totales y porcentaje", () => {
  test("CA-02 gastos, ingresos y disponible, que puede ser negativo", () => {
    expect(monthTotals([movement(300), income(100)], "CLP")).toEqual({
      expense: 300,
      income: 100,
      balance: -200,
    });
    expect(monthTotals([], "CLP")).toEqual({ expense: 0, income: 0, balance: 0 });
  });

  test("no suma monedas distintas de la de la familia", () => {
    const dollars = movement(5, { amount: { amount: 5, currency: "USD" } });
    expect(monthTotals([movement(300), dollars], "CLP")).toBeUndefined();
  });

  test("CA-05 en gastos, qué parte de los ingresos; en ingresos, 100; sin ingresos, nada", () => {
    const totals = { income: 1_850_000, expense: 1_120_450, balance: 729_550 };
    expect(percentOf(totals, "EXPENSE")).toBe(60.6);
    expect(percentOf(totals, "INCOME")).toBe(100);
    const none = { income: 0, expense: 10, balance: -10 };
    expect(percentOf(none, "EXPENSE")).toBeUndefined();
    expect(percentOf(none, "INCOME")).toBeUndefined();
  });
});

describe("tarjetas", () => {
  test("CA-07 activas en orden, también en cero; archivadas solo con monto y al final", () => {
    const categories = [
      category("vieja", 0, { status: "DEPRECATED" }),
      category("b", 2),
      category("a", 1),
      category("sinMonto", 3, { status: "DEPRECATED" }),
      category("sueldo", 0, { type: "INCOME" }),
    ];
    const cards = categoryCards(
      [movement(100), movement(50, { categoryId: "vieja" }), income(9, { categoryId: "sueldo" })],
      categories,
      "EXPENSE",
    );
    expect(cards.map(({ category, amount }) => [category.id, amount])).toEqual([
      ["a", 100],
      ["b", 0],
      ["vieja", 50],
    ]);
  });

  test("CA-09 los medios suman el total, con «Sin medio de pago» al final", () => {
    const methods = [
      { id: "old", name: "Cheque", status: "DEPRECATED" as const },
      { id: "cash", name: "Efectivo", status: "ACTIVE" as const },
      { id: "card", name: "Tarjeta", status: "ACTIVE" as const },
      { id: "gone", name: "Vale", status: "DEPRECATED" as const },
    ];
    const cards = methodCards(
      [
        movement(100, { paymentMethodId: "cash" }),
        movement(40, { paymentMethodId: "old" }),
        movement(7),
        income(9, { paymentMethodId: "card" }),
      ],
      methods,
      "EXPENSE",
    );
    expect(cards.map(({ method, amount }) => [method?.id, amount])).toEqual([
      ["cash", 100],
      ["card", 0],
      ["old", 40],
      [undefined, 7],
    ]);
  });
});

describe("comparación con el mes anterior", () => {
  const compare = (
    current: Movement[],
    previous: Movement[] | undefined,
    today: number,
    over: { month?: string; type?: "EXPENSE" | "INCOME" } = {},
  ) =>
    comparison({
      current,
      previous,
      type: over.type ?? "EXPENSE",
      month: over.month ?? "2026-12",
      currency: "CLP",
      today: new Date(2026, 11, today),
    });
  const lastMonth = (amount: number, day: number) => movement(amount, { occurredOn: at(day, 11) });

  test("CA-06 en el mes en curso compara los mismos días", () => {
    const current = [movement(95_200)];
    const previous = [lastMonth(100_000, 10), lastMonth(5_000, 11)];
    expect(compare(current, previous, 10)).toEqual({ percent: -4.8, outcome: "good" });
    // el día 31 no existe en noviembre: cuenta el mes entero
    expect(compare(current, previous, 31)?.percent).toBe(-9.3);
  });

  test("un mes pasado se compara entero", () => {
    const result = compare([movement(110)], [lastMonth(100, 29)], 1, { month: "2026-11" });
    expect(result).toEqual({ percent: 10, outcome: "bad" });
  });

  test("ingresos que suben son buenos, y sin cambio es neutro", () => {
    const up = compare([income(110)], [income(100, { occurredOn: at(1, 11) })], 5, {
      type: "INCOME",
    });
    expect(up).toEqual({ percent: 10, outcome: "good" });
    expect(compare([movement(100_001)], [lastMonth(100_000, 1)], 5)).toEqual({
      percent: 0,
      outcome: "same",
    });
  });

  test("redondea la mitad alejándose de cero", () => {
    expect(compare([movement(1_999)], [lastMonth(2_000, 1)], 5)?.percent).toBe(-0.1);
  });

  test("sin base o sin datos del mes anterior no hay comparación", () => {
    expect(compare([movement(10)], [], 5)).toBeUndefined();
    expect(compare([movement(10)], undefined, 5)).toBeUndefined();
    const dollars = lastMonth(5, 1);
    dollars.amount = { amount: 5, currency: "USD" };
    expect(compare([movement(10)], [dollars], 5)).toBeUndefined();
  });
});
