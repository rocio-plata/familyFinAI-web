// Reglas portadas de la app (BudgetCalculator y BudgetMonths): deben dar las mismas cifras.
import { type Category, inDisplayOrder } from "../categories/rules";
import { currentMonth, type Movement, shiftMonth } from "../movements/rules";

export type Budget = {
  id: string;
  categoryId: string;
  period: string;
  limitAmount: { amount: number; currency: string };
};

const MONTHS_AHEAD = 12;

/** El de la dirección: cualquiera pasado y hasta 12 adelante; si no, el actual. */
export function budgetMonth(value: string | null, today = new Date()) {
  const current = currentMonth(today);
  const last = shiftMonth(current, MONTHS_AHEAD);
  return value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value <= last ? value : current;
}

export const lastMonth = (today = new Date()) => shiftMonth(currentMonth(today), MONTHS_AHEAD);

export const isEditable = (month: string, today = new Date()) =>
  month >= currentMonth(today) && month <= lastMonth(today);

/** Cerca desde el 80 %, incluido gastar justo el límite. */
export function stateOf(spent: number, limit: number) {
  if (spent > limit) return "exceeded";
  return spent * 100 >= limit * 80 ? "near" : "within";
}

/** Nada si hay montos de otra moneda: no se pueden sumar. */
export function budgetView(
  budgets: Budget[],
  movements: Movement[],
  categories: Category[],
  currency: string,
) {
  const amounts = [
    ...budgets.map(({ limitAmount }) => limitAmount),
    ...movements.map(({ amount }) => amount),
  ];
  if (amounts.some((one) => one.currency !== currency)) return undefined;

  const expenses = movements.filter(({ type }) => type === "EXPENSE");
  const sum = (list: Movement[]) => list.reduce((total, { amount }) => total + amount.amount, 0);
  const spentIn = (id: string) => sum(expenses.filter(({ categoryId }) => categoryId === id));

  const ordered = inDisplayOrder(categories);
  const position = (id: string) => {
    const index = ordered.findIndex((category) => category.id === id);
    return index < 0 ? ordered.length : index;
  };
  const rows = [...budgets]
    .sort((a, b) => position(a.categoryId) - position(b.categoryId))
    .map((budget) => {
      const spent = spentIn(budget.categoryId);
      const limit = budget.limitAmount.amount;
      return {
        budget,
        category: ordered.find(({ id }) => id === budget.categoryId),
        spent,
        limit,
        remaining: limit - spent,
        state: stateOf(spent, limit),
      } as const;
    });

  const budgetedIds = new Set(budgets.map(({ categoryId }) => categoryId));
  const outside = ordered
    .filter(({ id, type }) => type === "EXPENSE" && !budgetedIds.has(id))
    .map((category) => ({ category, amount: spentIn(category.id) }))
    .filter(({ amount }) => amount > 0);

  const budgeted = rows.reduce((total, { limit }) => total + limit, 0);
  const spent = rows.reduce((total, row) => total + row.spent, 0);
  const total = sum(expenses);
  const summary = {
    budgeted,
    spent,
    remaining: budgeted - spent,
    outside: total - spent,
    total,
  };
  return { rows, outside, summary };
}
