// Reglas portadas de la app (HighlightsCalculator): deben dar las mismas cifras.
import { type Budget, budgetView } from "../budgets/rules";
import { type Category, inDisplayOrder } from "../categories/rules";
import { comparison, monthTotals, variation } from "../dashboard/rules";
import { currentMonth, type Movement } from "../movements/rules";

const MAX_HIGHLIGHTS = 5;
/** Una variación de categoría es relevante desde este porcentaje… */
const MIN_PERCENT = 20;
/** …y si la diferencia supera 1/20 (el 5 %) del gasto del mes anterior en los mismos días. */
const MIN_SHARE_DIVISOR = 20;
/** La proyección de un presupuesto se calcula desde este día del mes. */
const MIN_PROJECTION_DAY = 7;

type Change = NonNullable<ReturnType<typeof variation>>;

export type Highlight =
  | { kind: "exceeded"; category: Category; spent: number; limit: number; by: number }
  | { kind: "near"; category: Category; spent: number; limit: number; remaining: number }
  /** Aún dentro, pero al ritmo de hoy se superará alrededor del día `day`. */
  | {
      kind: "projected";
      category: Category;
      spent: number;
      limit: number;
      projected: number;
      day: number;
    }
  | {
      kind: "totals";
      expense: number;
      income: number;
      expenseChange: Change | undefined;
      incomeChange: Change | undefined;
    }
  | { kind: "variation"; category: Category; current: number; previous: number; change: Change }
  | { kind: "largest"; movement: Movement; category: Category | undefined };

type Input = {
  /** Movimientos del mes de `today`. */
  current: Movement[];
  previous: Movement[] | undefined;
  budgets: Budget[] | undefined;
  /** Con las archivadas. */
  categories: Category[];
  currency: string;
  today: Date;
};

type Projected = Extract<Highlight, { kind: "projected" }>;

/** Ritmo lineal: lo gastado hasta hoy por los días del mes. */
function projection(category: Category, spent: number, limit: number, today: Date): Projected[] {
  const day = today.getDate();
  if (day < MIN_PROJECTION_DAY || spent <= 0) return [];
  const length = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const projected = Math.ceil((spent * length) / day);
  if (projected <= limit) return [];
  const reached = Math.ceil((limit * day) / spent);
  return [{ kind: "projected", category, spent, limit, projected, day: reached }];
}

const sumOf = (movements: Movement[]) =>
  movements.reduce((total, { amount }) => total + amount.amount, 0);

/** En orden fijo y como mucho 5. Vacía si el mes no tiene movimientos. */
export function highlights(input: Input): Highlight[] {
  const totals = totalsOf(input);
  const budgets = budgetsOf(input);
  return [
    ...budgets.filter(({ kind }) => kind === "exceeded"),
    ...budgets.filter(({ kind }) => kind === "near"),
    ...budgets
      .filter((one): one is Projected => one.kind === "projected")
      .sort((a, b) => a.day - b.day),
    ...(totals ? [totals, ...variationsOf(input), ...largestOf(input)] : []),
  ].slice(0, MAX_HIGHLIGHTS);
}

function budgetsOf({ budgets, current, categories, currency, today }: Input): Highlight[] {
  const rows = budgets && budgetView(budgets, current, categories, currency)?.rows;
  return (rows ?? []).flatMap(({ category, spent, limit, state }): Highlight[] => {
    if (!category) return [];
    if (state === "within") return projection(category, spent, limit, today);
    return state === "exceeded"
      ? [{ kind: state, category, spent, limit, by: spent - limit }]
      : [{ kind: state, category, spent, limit, remaining: limit - spent }];
  });
}

/** Nada sin movimientos o con monedas mezcladas. */
function totalsOf({ current, previous, currency, today }: Input): Highlight | undefined {
  const totals = current.length > 0 ? monthTotals(current, currency) : undefined;
  if (!totals) return undefined;
  const base = { current, previous, month: currentMonth(today), currency, today };
  return {
    kind: "totals",
    expense: totals.expense,
    income: totals.income,
    expenseChange: comparison({ ...base, type: "EXPENSE" }),
    incomeChange: comparison({ ...base, type: "INCOME" }),
  };
}

/** Categorías de gasto que cambiaron de forma relevante; la de mayor diferencia primero. */
function variationsOf({ current, previous, categories, currency, today }: Input): Highlight[] {
  if (!previous || previous.some(({ amount }) => amount.currency !== currency)) return [];
  const untilToday = (movements: Movement[]) =>
    movements.filter(
      (one) => one.type === "EXPENSE" && new Date(one.occurredOn).getDate() <= today.getDate(),
    );
  const spent = untilToday(current);
  const before = untilToday(previous);
  const beforeTotal = sumOf(before);

  return inDisplayOrder(categories)
    .filter(({ type }) => type === "EXPENSE")
    .flatMap((category) => {
      const ofCategory = (one: Movement) => one.categoryId === category.id;
      const now = sumOf(spent.filter(ofCategory));
      const base = sumOf(before.filter(ofCategory));
      const change = variation(now, base, "EXPENSE");
      const relevant =
        change &&
        Math.abs(change.percent) >= MIN_PERCENT &&
        Math.abs(now - base) * MIN_SHARE_DIVISOR > beforeTotal;
      return relevant
        ? [{ kind: "variation" as const, category, current: now, previous: base, change }]
        : [];
    })
    .sort((a, b) => Math.abs(b.current - b.previous) - Math.abs(a.current - a.previous));
}

/** El gasto de mayor monto; con empate, el registrado más tarde. */
function largestOf({ current, categories }: Input): Highlight[] {
  const [movement] = current
    .filter(({ type }) => type === "EXPENSE")
    .sort(
      (a, b) =>
        b.amount.amount - a.amount.amount || Date.parse(b.createdAt) - Date.parse(a.createdAt),
    );
  if (!movement) return [];
  const category = categories.find(({ id }) => id === movement.categoryId);
  return [{ kind: "largest", movement, category }];
}
