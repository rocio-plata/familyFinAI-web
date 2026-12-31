import { describe, expect, test } from "vitest";
import { budgetMonth, budgetView, isEditable, stateOf } from "./rules";

const today = new Date(2026, 11, 30);

describe("meses", () => {
  test("cualquiera pasado y hasta 12 adelante; si no, el actual", () => {
    expect(budgetMonth("2020-01", today)).toBe("2020-01");
    expect(budgetMonth("2027-12", today)).toBe("2027-12");
    expect(budgetMonth("2028-01", today)).toBe("2026-12");
    expect(budgetMonth("2026-13", today)).toBe("2026-12");
    expect(budgetMonth(null, today)).toBe("2026-12");
  });

  test("CA-11 solo se cambian el actual y los siguientes", () => {
    expect(isEditable("2026-11", today)).toBe(false);
    expect(isEditable("2026-12", today)).toBe(true);
    expect(isEditable("2027-12", today)).toBe(true);
    expect(isEditable("2028-01", today)).toBe(false);
  });
});

const category = (id: string, order: number, status = "ACTIVE", type = "EXPENSE") => ({
  id,
  type: type as "EXPENSE" | "INCOME",
  name: id,
  status: status as "ACTIVE" | "DEPRECATED",
  displayOrder: order,
  tags: [],
});
const budget = (categoryId: string, amount: number, currency = "CLP") => ({
  id: `b-${categoryId}`,
  categoryId,
  period: "2026-12",
  limitAmount: { amount, currency },
});
const movement = (categoryId: string, amount: number, type = "EXPENSE", currency = "CLP") => ({
  id: `${categoryId}-${amount}`,
  type: type as "EXPENSE" | "INCOME",
  amount: { amount, currency },
  categoryId,
  title: "x",
  recordedBy: "u1",
  occurredOn: "2026-12-10T12:00:00Z",
  createdAt: "2026-12-10T12:00:00Z",
});

describe("cifras del mes", () => {
  test("CA-06 estado al 79 %, 80 %, 100 % y más", () => {
    expect([79, 80, 100, 101].map((spent) => stateOf(spent, 100))).toEqual([
      "within",
      "near",
      "near",
      "exceeded",
    ]);
  });

  test("CA-07 separa lo presupuestado de lo libre, en el orden de las categorías", () => {
    const view = budgetView(
      [budget("casa", 100_000), budget("comida", 200_000)],
      [
        movement("comida", 170_000),
        movement("casa", 40_000),
        movement("ocio", 90_000),
        movement("sueldo", 500_000, "INCOME"),
      ],
      [
        category("comida", 0),
        category("casa", 1),
        category("ocio", 2, "DEPRECATED"),
        category("viajes", 3),
      ],
      "CLP",
    );
    expect(view?.rows.map(({ budget, spent }) => [budget.categoryId, spent])).toEqual([
      ["comida", 170_000],
      ["casa", 40_000],
    ]);
    expect(view?.outside.map(({ category, amount }) => [category.id, amount])).toEqual([
      ["ocio", 90_000],
    ]);
    expect(view?.summary).toEqual({
      budgeted: 300_000,
      spent: 210_000,
      remaining: 90_000,
      outside: 90_000,
      total: 300_000,
    });
  });

  test("con otra moneda no se suma", () => {
    expect(budgetView([budget("a", 10, "USD")], [], [], "CLP")).toBeUndefined();
    expect(budgetView([], [movement("a", 1, "EXPENSE", "USD")], [], "CLP")).toBeUndefined();
  });
});
