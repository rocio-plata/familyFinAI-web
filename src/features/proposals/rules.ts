// Reglas portadas de la app (ProposalsCalculator y ConceptKey): deben proponer lo mismo que allí.
import type { Budget } from "../budgets/rules";
import { type Category, inDisplayOrder } from "../categories/rules";
import { dayOf, type Movement, shiftMonth } from "../movements/rules";

/** Días de margen tras el día habitual antes de dar algo por faltante. */
const GRACE_DAYS = 3;
/** Los presupuestos del mes siguiente se proponen cuando faltan estos días o menos. */
const NEXT_MONTH_DAYS = 7;
/** Meses anteriores con gasto que necesita una categoría para proponer su presupuesto. */
const MIN_MONTHS_WITH_SPENDING = 2;

type Missing = {
  /** La misma situación da la misma clave y otro mes o concepto, otra. */
  key: string;
  title: string;
  /** El del último registro, en la unidad menor. */
  amount: number;
  usualDay: number;
};

export type MissingExpense = Missing & {
  kind: "expense";
  categoryId: string;
  tagId: string | null;
  methodId: string | null;
};

export type MissingTransfer = Missing & {
  kind: "transfer";
  counterpartFamilyName: string;
  /** La última: sus dos partes se leen al registrarla. */
  transferId: string;
};

export type Proposal = MissingExpense | MissingTransfer;

export type ProposalsInput = {
  /** «AAAA-MM-DD» */
  today: string;
  current: Movement[];
  /** Los 3 meses anteriores; el primero es el mes pasado. */
  previous: Movement[][];
  categories: Category[];
  currency: string;
};

/** Sin mayúsculas, tildes ni espacios sobrantes; no agrupa conceptos parecidos. */
export const conceptKey = (title: string) =>
  title
    .trim()
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/\p{Mn}+/gu, "")
    .toLowerCase();

const newestFirst = (a: Movement, b: Movement) =>
  dayOf(b.occurredOn).localeCompare(dayOf(a.occurredOn)) || b.createdAt.localeCompare(a.createdAt);

const byUsualDay = (a: Missing, b: Missing) => {
  const [first, second] = [conceptKey(a.title), conceptKey(b.title)];
  return a.usualDay - b.usualDay || (first < second ? -1 : Number(first > second));
};

function groupBy(movements: Movement[], keyOf: (one: Movement) => string) {
  const groups = new Map<string, Movement[]>();
  for (const movement of movements) {
    const key = keyOf(movement);
    groups.set(key, [...(groups.get(key) ?? []), movement]);
  }
  return groups;
}

/**
 * El último registro y el día habitual de algo que se repitió en todos los meses con montos parecidos
 * y que ya debería estar en este; nada si no se cumple.
 */
function overdue(byMonth: Movement[][], today: string) {
  if (byMonth.some((month) => month.length === 0)) return undefined;
  const all = byMonth.flat().sort(newestFirst);
  const latest = all[0];
  if (!latest) return undefined;
  const { amount } = latest.amount;
  // no más de un 10 % de diferencia con el último
  if (all.some((one) => Math.abs(one.amount.amount - amount) * 10 > amount)) return undefined;

  const [year, month, day] = today.split("-").map(Number) as [number, number, number];
  const length = new Date(year, month, 0).getDate();
  const usual = Math.max(...all.map((one) => Number(dayOf(one.occurredOn).slice(8))));
  const usualDay = Math.min(usual, length);
  return day > usualDay + GRACE_DAYS ? { latest, usualDay } : undefined;
}

function missingExpenses(input: ProposalsInput, current: Movement[], previous: Movement[][]) {
  const registered = new Set(
    current.filter((one) => one.type === "EXPENSE").map((one) => conceptKey(one.title)),
  );
  // las transferencias entre familias tienen su propia propuesta
  const byMonth = previous.map((month) =>
    groupBy(
      month.filter((one) => one.type === "EXPENSE" && !one.transfer),
      (one) => JSON.stringify([conceptKey(one.title), one.categoryId]),
    ),
  );

  return [...(byMonth[0]?.keys() ?? [])]
    .flatMap((group): MissingExpense[] => {
      const [concept, categoryId] = JSON.parse(group) as [string, string];
      if (!concept || registered.has(concept)) return [];
      const found = overdue(
        byMonth.map((month) => month.get(group) ?? []),
        input.today,
      );
      if (!found || !input.categories.some(({ id }) => id === categoryId)) return [];
      const { latest, usualDay } = found;
      return [
        {
          kind: "expense",
          key: `recurring|${concept}|${categoryId}|${input.today.slice(0, 7)}`,
          title: latest.title.trim(),
          categoryId,
          tagId: latest.tagId ?? null,
          methodId: latest.paymentMethodId ?? null,
          amount: latest.amount.amount,
          usualDay,
        },
      ];
    })
    .sort(byUsualDay);
}

/** Las que salen hacia otra familia de la persona: sin su id, no está en las dos. */
function missingTransfers(input: ProposalsInput, current: Movement[], previous: Movement[][]) {
  const byDestination = (movements: Movement[]) =>
    groupBy(
      movements.filter(
        ({ transfer }) =>
          transfer?.direction === "OUT" && transfer.linked && transfer.counterpartFamilyId,
      ),
      (one) => JSON.stringify([conceptKey(one.title), one.transfer?.counterpartFamilyId]),
    );
  const registered = byDestination(current);
  const byMonth = previous.map(byDestination);

  return [...(byMonth[0]?.keys() ?? [])]
    .flatMap((group): MissingTransfer[] => {
      const [concept, counterpartId] = JSON.parse(group) as [string, string];
      if (!concept || registered.has(group)) return [];
      const found = overdue(
        byMonth.map((month) => month.get(group) ?? []),
        input.today,
      );
      if (!found?.latest.transfer) return [];
      const { latest, usualDay } = found;
      const { id, counterpartFamilyName } = found.latest.transfer;
      return [
        {
          kind: "transfer",
          key: `transfer|${concept}|${counterpartId}|${input.today.slice(0, 7)}`,
          title: latest.title.trim(),
          counterpartFamilyName,
          transferId: id,
          amount: latest.amount.amount,
          usualDay,
        },
      ];
    })
    .sort(byUsualDay);
}

/** Gastos y transferencias que faltan este mes, por día habitual; solo en la moneda de la familia. */
export function missing(input: ProposalsInput): Proposal[] {
  const inCurrency = (list: Movement[]) =>
    list.filter((one) => one.amount.currency === input.currency);
  const current = inCurrency(input.current);
  const previous = input.previous.map(inCurrency);
  return [
    ...missingExpenses(input, current, previous),
    ...missingTransfers(input, current, previous),
  ];
}

export type BudgetPlan = {
  kind: "budgets";
  key: string;
  /** El mes sin presupuestos para el que se proponen. */
  month: string;
  /** En el orden de las categorías. */
  items: { categoryId: string; limit: number }[];
};

type BudgetPlanInput = Omit<ProposalsInput, "current"> & {
  /** Los del mes en curso y el siguiente; sin datos no se propone. */
  budgets: { current?: Budget[]; next?: Budget[] };
};

/** El promedio, y después dos cifras significativas: siempre hacia arriba. */
export function proposedLimit(total: number) {
  const average = Math.ceil(total / 3);
  if (average < 100) return average;
  const step = 10 ** (String(average).length - 2);
  return Math.ceil(average / step) * step;
}

/** El mes en curso si está vacío; si no, el siguiente cuando este termina y el otro está vacío. */
function targetMonth({ today, budgets }: BudgetPlanInput) {
  const [year, month, day] = today.split("-").map(Number) as [number, number, number];
  const current = today.slice(0, 7);
  if (!budgets.current) return undefined;
  if (budgets.current.length === 0) return current;
  const daysLeft = new Date(year, month, 0).getDate() - day;
  return daysLeft <= NEXT_MONTH_DAYS && budgets.next?.length === 0
    ? shiftMonth(current, 1)
    : undefined;
}

/** Un límite por categoría de gasto activa, según lo gastado los meses anteriores. */
export function budgetPlan(input: BudgetPlanInput): BudgetPlan | undefined {
  const month = targetMonth(input);
  if (!month) return undefined;
  const items = inDisplayOrder(input.categories)
    .filter(({ type, status }) => type === "EXPENSE" && status === "ACTIVE")
    .flatMap(({ id }) => {
      const monthly = input.previous.map((movements) =>
        movements
          .filter(
            ({ type, categoryId, amount }) =>
              type === "EXPENSE" && categoryId === id && amount.currency === input.currency,
          )
          .reduce((total, { amount }) => total + amount.amount, 0),
      );
      if (monthly.filter((total) => total > 0).length < MIN_MONTHS_WITH_SPENDING) return [];
      const total = monthly.reduce((sum, one) => sum + one, 0);
      return [{ categoryId: id, limit: proposedLimit(total) }];
    });
  return items.length > 0 ? { kind: "budgets", key: `budgets|${month}`, month, items } : undefined;
}

export type Recategorize = {
  kind: "recategorize";
  key: string;
  title: string;
  type: Movement["type"];
  /** La categoría habitual del concepto y su etiqueta más usada. */
  categoryId: string;
  tagId: string | null;
  /** Los que están fuera, del más reciente al más antiguo. */
  movements: Movement[];
};

/** Movimientos necesarios de un concepto para proponer ordenarlo. */
const MIN_CONCEPT_MOVEMENTS = 4;

/** La más frecuente en la habitual, en empate la del más reciente, si sigue activa. */
function targetTag(habitual: Movement[], target: Category) {
  const counts = new Map<string | null, number>();
  for (const { tagId } of habitual) {
    counts.set(tagId ?? null, (counts.get(tagId ?? null) ?? 0) + 1);
  }
  const top = Math.max(...counts.values());
  const latest = [...habitual]
    .sort(newestFirst)
    .find((one) => counts.get(one.tagId ?? null) === top);
  const active = target.tags.some((tag) => tag.id === latest?.tagId && tag.status === "ACTIVE");
  return active ? (latest?.tagId ?? null) : null;
}

/** Conceptos casi siempre en una categoría activa y alguna vez en otra. */
export function recategorizations(input: ProposalsInput): Recategorize[] {
  // las transferencias se cambian desde su formulario
  const all = [input.current, ...input.previous]
    .flat()
    .filter((one) => !one.transfer && one.amount.currency === input.currency);
  const groups = groupBy(all, (one) => JSON.stringify([conceptKey(one.title), one.type]));

  return [...groups]
    .flatMap(([group, movements]): Recategorize[] => {
      const [concept, type] = JSON.parse(group) as [string, Movement["type"]];
      if (!concept || movements.length < MIN_CONCEPT_MOVEMENTS) return [];
      const [categoryId, habitual] = [...groupBy(movements, (one) => one.categoryId)].sort(
        (a, b) => b[1].length - a[1].length,
      )[0] as [string, Movement[]];
      // al menos el 75 % en la habitual
      if (habitual.length * 4 < movements.length * 3) return [];
      const target = input.categories.find(({ id }) => id === categoryId);
      const outside = movements.filter((one) => one.categoryId !== categoryId);
      if (target?.status !== "ACTIVE" || outside.length === 0) return [];
      return [
        {
          kind: "recategorize",
          key: `recategorize|${concept}|${type}|${categoryId}`,
          title: ([...movements].sort(newestFirst)[0] as Movement).title.trim(),
          type,
          categoryId,
          tagId: targetTag(habitual, target),
          movements: outside.sort(newestFirst),
        },
      ];
    })
    .sort((a, b) => {
      const [first, second] = [conceptKey(a.title), conceptKey(b.title)];
      return b.movements.length - a.movements.length || (first < second ? -1 : 1);
    });
}
