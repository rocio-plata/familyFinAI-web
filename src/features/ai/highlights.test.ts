// Casos de HighlightsCalculatorTest de la app.
import { describe, expect, test } from "vitest";
import type { Budget } from "../budgets/rules";
import type { Category, CategoryType } from "../categories/rules";
import { comparison } from "../dashboard/rules";
import type { Movement } from "../movements/rules";
import { type Highlight, highlights } from "./highlights";

const today = new Date(2026, 11, 12, 15);
let next = 0;

type Extra = Partial<{
  type: CategoryType;
  categoryId: string;
  currency: string;
  createdAt: string;
}>;

function movement(date: Date, amount: number, extra: Extra = {}): Movement {
  const { type = "EXPENSE", categoryId = "food", currency = "CLP" } = extra;
  next += 1;
  return {
    id: `m${next}`,
    type,
    amount: { amount, currency },
    categoryId,
    title: `Movimiento ${next}`,
    recordedBy: "u1",
    occurredOn: date.toISOString(),
    createdAt: extra.createdAt ?? "2026-01-01T00:00:00Z",
  };
}
const now = (day: number, amount: number, extra?: Extra) =>
  movement(new Date(2026, 11, day, 12), amount, extra);
const last = (day: number, amount: number, extra?: Extra) =>
  movement(new Date(2026, 10, day, 12), amount, extra);
const food = { categoryId: "food" };
const home = { categoryId: "home" };
const fun = { categoryId: "fun" };
const salary = { type: "INCOME", categoryId: "salary" } as const;

const category = (id: string, type: CategoryType = "EXPENSE", archived = false): Category => ({
  id,
  type,
  name: `Cat ${id}`,
  status: archived ? "DEPRECATED" : "ACTIVE",
  displayOrder: 0,
  tags: [],
});
const categories = [
  category("food"),
  category("home"),
  category("fun"),
  category("old", "EXPENSE", true),
  category("salary", "INCOME"),
];

const budget = (categoryId: string, limit: number, currency = "CLP"): Budget => ({
  id: `b-${categoryId}`,
  categoryId,
  period: "2026-12",
  limitAmount: { amount: limit, currency },
});

type Case = Partial<{ previous: Movement[]; budgets: Budget[]; today: Date }>;
const run = (current: Movement[], extra: Case = {}) =>
  highlights({
    current,
    previous: [],
    budgets: [],
    categories,
    currency: "CLP",
    today,
    ...extra,
  });

const only = <K extends Highlight["kind"]>(list: Highlight[], kind: K) =>
  list.filter((one): one is Extract<Highlight, { kind: K }> => one.kind === kind);

describe("totales del mes (CA-01)", () => {
  test("se comparan como en «Inicio», del día 1 a hoy", () => {
    const current = [now(3, 120_000), now(10, 30_000), now(2, 900_000, salary)];
    // el día 20 del mes anterior queda fuera del tramo
    const previous = [last(5, 100_000), last(20, 500_000), last(1, 1_000_000, salary)];
    const [totals] = only(run(current, { previous }), "totals");
    expect(totals).toMatchObject({ expense: 150_000, income: 900_000 });
    const base = { current, previous, month: "2026-12", currency: "CLP", today };
    expect(totals?.expenseChange).toEqual(comparison({ ...base, type: "EXPENSE" }));
    expect(totals?.expenseChange?.percent).toBe(50);
    expect(totals?.incomeChange?.percent).toBe(-10);
  });

  test("el día 31 se compara con un mes completo de 30", () => {
    const end = new Date(2026, 11, 31, 12);
    const [totals] = only(
      run([movement(end, 200_000)], {
        previous: [movement(new Date(2026, 10, 30, 12), 100_000)],
        today: end,
      }),
      "totals",
    );
    expect(totals?.expenseChange?.percent).toBe(100);
  });

  test("sin mes anterior, con otra moneda o base cero no hay comparación", () => {
    const current = [now(3, 100_000), now(4, 50_000, salary)];
    for (const previous of [undefined, [last(3, 80_000, { currency: "USD" })]]) {
      const [totals] = only(run(current, { previous }), "totals");
      expect(totals?.expenseChange).toBeUndefined();
      expect(totals?.incomeChange).toBeUndefined();
    }
    const [totals] = only(run(current, { previous: [last(3, 80_000)] }), "totals");
    expect(totals?.expenseChange).toBeDefined();
    expect(totals?.incomeChange).toBeUndefined();
  });

  test("con monedas mezcladas no se suma", () => {
    expect(only(run([now(3, 100), now(4, 50, { currency: "USD" })]), "totals")).toEqual([]);
  });
});

describe("variación por categoría (CA-02)", () => {
  const variations = (current: Movement[], previous?: Movement[]) =>
    only(run(current, { previous }), "variation");

  test("desde el 20 % entra y con 19,9 % no", () => {
    const [one, ...rest] = variations(
      [now(2, 120_000, food), now(3, 119_900, home)],
      [last(2, 100_000, food), last(3, 100_000, home)],
    );
    expect(rest).toEqual([]);
    expect(one).toMatchObject({ current: 120_000, previous: 100_000, change: { percent: 20 } });
  });

  test("la diferencia tiene que superar el 5 % del gasto anterior", () => {
    const previous = [last(2, 100_000, food), last(3, 900_000, home)];
    const rest = now(3, 900_000, home);
    expect(variations([now(2, 150_000, food), rest], previous)).toEqual([]);
    expect(variations([now(2, 150_001, food), rest], previous)).toHaveLength(1);
  });

  test("sin gasto anterior en la categoría no hay base", () => {
    expect(
      variations([now(2, 100_000, food), now(3, 300_000, fun)], [last(2, 100_000, food)]),
    ).toEqual([]);
  });

  test("una archivada que baja es favorable", () => {
    const [one] = variations(
      [now(3, 100_000, food)],
      [last(2, 100_000, { categoryId: "old" }), last(3, 100_000, food)],
    );
    expect(one).toMatchObject({ current: 0, change: { percent: -100, outcome: "good" } });
    expect(one?.category.id).toBe("old");
  });

  test("cuenta solo del día 1 a hoy", () => {
    const [one] = variations(
      [now(2, 200_000, food)],
      [last(2, 100_000, food), last(20, 100_000, food)],
    );
    expect(one?.change.percent).toBe(100);
  });

  test("sin mes anterior o con otra moneda no hay", () => {
    expect(variations([now(2, 500_000, food)])).toEqual([]);
    expect(variations([now(2, 500_000, food)], [last(2, 100, { currency: "USD" })])).toEqual([]);
  });

  test("la de mayor diferencia va primero y los ingresos no entran", () => {
    const result = variations(
      [now(2, 150_000, food), now(3, 300_000, home), now(4, 900_000, salary)],
      [last(2, 100_000, food), last(3, 100_000, home), last(4, 100_000, salary)],
    );
    expect(result.map((one) => one.category.id)).toEqual(["home", "food"]);
  });
});

describe("presupuestos (CA-03)", () => {
  test("excedido y al 80 % exacto, con lo que sobra o queda", () => {
    const result = run([now(2, 120_000, food), now(3, 80_000, home), now(4, 10_000, fun)], {
      budgets: [budget("food", 100_000), budget("home", 100_000), budget("fun", 100_000)],
    });
    expect(only(result, "exceeded")).toMatchObject([{ category: { id: "food" }, by: 20_000 }]);
    expect(only(result, "near")).toMatchObject([{ category: { id: "home" }, remaining: 20_000 }]);
  });

  test("gastar justo el límite es estar cerca", () => {
    const result = run([now(2, 100_000, food)], { budgets: [budget("food", 100_000)] });
    expect(only(result, "near")).toMatchObject([{ remaining: 0 }]);
    expect(only(result, "exceeded")).toEqual([]);
  });

  test("con monedas mezcladas o sin datos no hay", () => {
    const current = [now(2, 120_000, food)];
    for (const budgets of [undefined, [budget("food", 10, "USD")]]) {
      expect(only(run(current, { budgets }), "exceeded")).toEqual([]);
    }
  });
});

describe("mayor gasto (CA-03)", () => {
  test("el de mayor monto, con su categoría", () => {
    const big = now(5, 90_000, home);
    const [one] = only(run([now(2, 10_000), big, now(3, 500_000, salary)]), "largest");
    expect(one?.movement).toBe(big);
    expect(one?.category?.id).toBe("home");
  });

  test("con empate, el registrado más tarde", () => {
    const first = now(2, 50_000, { createdAt: "2026-12-02T10:00:00Z" });
    const later = now(1, 50_000, { createdAt: "2026-12-03T10:00:00Z" });
    expect(only(run([first, later]), "largest")[0]?.movement).toBe(later);
  });

  test("una categoría desconocida queda sin nombre y sin gastos no hay", () => {
    const [one] = only(run([now(2, 1, { categoryId: "?" })]), "largest");
    expect(one?.category).toBeUndefined();
    expect(only(run([now(2, 50_000, salary)]), "largest")).toEqual([]);
  });
});

describe("orden y máximo (CA-04)", () => {
  test("orden fijo y como mucho 5", () => {
    const result = run([now(2, 300_000, food), now(2, 250_000, home), now(2, 200_000, fun)], {
      previous: [last(2, 100_000, food), last(2, 100_000, home), last(2, 100_000, fun)],
      budgets: [budget("food", 200_000), budget("home", 300_000)],
    });
    expect(result.map((one) => one.kind)).toEqual([
      "exceeded",
      "near",
      "totals",
      "variation",
      "variation",
    ]);
    expect(only(result, "variation").map((one) => one.category.id)).toEqual(["food", "home"]);
  });

  test("con pocos, el mayor gasto al final", () => {
    expect(run([now(2, 50_000)]).map((one) => one.kind)).toEqual(["totals", "largest"]);
  });

  test("sin movimientos en el mes no hay nada, aunque haya presupuestos", () => {
    expect(run([], { previous: [last(3, 80_000)], budgets: [budget("food", 100_000)] })).toEqual(
      [],
    );
  });
});

describe("proyección de un presupuesto (CA-08)", () => {
  const at = (day: number) => new Date(2026, 10, day, 12);
  const onDay = (day: number, spent: number, limit = 150_000) =>
    run([movement(at(1), spent)], { budgets: [budget("food", limit)], today: at(day) });
  const projected = (list: Highlight[]) => only(list, "projected");

  test("el día 10 de un mes de 30 se superaría hacia el día 25", () => {
    expect(projected(onDay(10, 60_000))).toMatchObject([
      { category: { id: "food" }, spent: 60_000, limit: 150_000, projected: 180_000, day: 25 },
    ]);
  });

  test("solo desde el día 7, redondeando hacia arriba", () => {
    expect(projected(onDay(5, 60_000))).toEqual([]);
    expect(projected(onDay(6, 60_000))).toEqual([]);
    expect(projected(onDay(7, 60_000))).toMatchObject([{ projected: 257_143, day: 18 }]);
  });

  test("no si solo llega al límite o no hay gasto en la categoría", () => {
    expect(projected(onDay(10, 50_000))).toEqual([]);
    const other = run([movement(at(1), 1000, home)], {
      budgets: [budget("food", 100)],
      today: at(10),
    });
    expect(projected(other)).toEqual([]);
  });

  test("una categoría cerca o excedida no se repite", () => {
    expect(onDay(10, 125_000).map(({ kind }) => kind)).not.toContain("projected");
    expect(onDay(10, 160_000).map(({ kind }) => kind)).not.toContain("projected");
  });

  test("va tras las cercanas, por día, y dentro del máximo de 5", () => {
    const spent = (amount: number, categoryId: string) => movement(at(1), amount, { categoryId });
    const result = run(
      [spent(200_000, "food"), spent(85_000, "home"), spent(60_000, "fun"), spent(40_000, "old")],
      {
        budgets: [
          budget("food", 100_000),
          budget("home", 100_000),
          budget("fun", 150_000),
          budget("old", 75_000),
        ],
        today: at(10),
      },
    );
    expect(result).toHaveLength(5);
    expect(result.slice(0, 4).map(({ kind }) => kind)).toEqual([
      "exceeded",
      "near",
      "projected",
      "projected",
    ]);
    expect(projected(result).map(({ day }) => day)).toEqual([19, 25]);
  });
});
