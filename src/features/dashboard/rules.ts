// Reglas portadas de la app (DashboardCalculator y Variation): deben dar las mismas cifras.
import { type Category, type CategoryType, inDisplayOrder } from "../categories/rules";
import { currentMonth, type Movement, totals } from "../movements/rules";
import type { PaymentMethod } from "../payment-methods/types";

export type Totals = ReturnType<typeof totals>;

const inCurrency = (movements: Movement[], currency: string) =>
  movements.every(({ amount }) => amount.currency === currency);

/** Nada si hay movimientos de otra moneda: no se pueden sumar. */
export const monthTotals = (movements: Movement[], currency: string): Totals | undefined =>
  inCurrency(movements, currency) ? totals(movements) : undefined;

// un decimal, con la mitad alejándose de cero; los montos son enteros
const oneDecimal = (part: number, whole: number) =>
  (Math.sign(part) * Math.round(Math.abs((part * 1000) / whole))) / 10 || 0;

/** En gastos, qué parte de los ingresos; en ingresos, 100. Sin ingresos, nada. */
export function percentOf({ income, expense }: Totals, type: CategoryType) {
  if (income <= 0) return undefined;
  return type === "INCOME" ? 100 : oneDecimal(expense, income);
}

const sumOf = (movements: Movement[]) =>
  movements.reduce((total, { amount }) => total + amount.amount, 0);

/** Las activas en el orden de la gestión, aunque estén en cero; las archivadas con monto, al final. */
export function categoryCards(movements: Movement[], categories: Category[], type: CategoryType) {
  const cards = inDisplayOrder(categories)
    .filter((category) => category.type === type)
    .map((category) => ({
      category,
      amount: sumOf(movements.filter((one) => one.type === type && one.categoryId === category.id)),
    }));
  return [
    ...cards.filter(({ category }) => category.status === "ACTIVE"),
    ...cards.filter(({ category, amount }) => category.status !== "ACTIVE" && amount > 0),
  ];
}

type MethodCard = { method?: PaymentMethod; amount: number };

/** Como las categorías y en el orden del backend; al final, «Sin medio de pago» si hace falta. */
export function methodCards(
  movements: Movement[],
  methods: PaymentMethod[],
  type: CategoryType,
): MethodCard[] {
  const ofType = movements.filter((one) => one.type === type);
  const cards = methods.map((method) => ({
    method,
    amount: sumOf(ofType.filter((one) => one.paymentMethodId === method.id)),
  }));
  const unassigned = sumOf(ofType.filter((one) => !one.paymentMethodId));
  return [
    ...cards.filter(({ method }) => method.status === "ACTIVE"),
    ...cards.filter(({ method, amount }) => method.status !== "ACTIVE" && amount > 0),
    ...(unassigned > 0 ? [{ amount: unassigned }] : []),
  ];
}

type Comparison = {
  current: Movement[];
  previous: Movement[] | undefined;
  type: CategoryType;
  month: string;
  currency: string;
  today: Date;
};

/** Variación respecto del mes anterior; en el mes en curso, los mismos días de ambos. */
export function comparison(input: Comparison) {
  const { current, previous, type, month, currency, today } = input;
  if (!previous || !inCurrency(previous, currency)) return undefined;
  const lastDay = month === currentMonth(today) ? today.getDate() : 31;
  const total = (movements: Movement[]) =>
    sumOf(
      movements.filter((one) => one.type === type && new Date(one.occurredOn).getDate() <= lastDay),
    );
  return variation(total(current), total(previous), type);
}

/** Nada si la base es cero: no hay porcentaje. Favorable: gastos que bajan o ingresos que suben. */
export function variation(current: number, base: number, type: CategoryType) {
  if (base === 0) return undefined;
  const percent = oneDecimal(current - base, base);
  const good = percent > 0 === (type === "INCOME");
  return { percent, outcome: percent === 0 ? "same" : good ? "good" : "bad" } as const;
}
