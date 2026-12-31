// Reglas portadas de la app (ReportCalculator): deben dar las mismas cifras.
import type { Category, CategoryType } from "../categories/rules";
import type { Movement } from "../movements/rules";
import type { PaymentMethod } from "../payment-methods/types";

export type Grouping = "category" | "tag" | "method";
export type Query = { type: CategoryType; grouping: Grouping };
export type Catalog = { categories: Category[]; methods: PaymentMethod[] };

/** Los grupos sin nombre propio: sin etiqueta, sin medio de pago o fuera de su catálogo. */
export const NONE = "ninguno";
export const UNAVAILABLE = "no-disponible";

export type Group = {
  key: string;
  name?: string;
  /** Solo en una etiqueta. */
  categoryName?: string;
  archived: boolean;
  amount: number;
  /** Del total, con un decimal. */
  share: number;
};

/** A qué grupo pertenece un movimiento; uno que no está en su catálogo va aparte. */
export function keyOf(movement: Movement, grouping: Grouping, { categories, methods }: Catalog) {
  const category = categories.find(({ id }) => id === movement.categoryId);
  if (grouping === "category") return category ? category.id : UNAVAILABLE;
  if (grouping === "tag") {
    if (!movement.tagId) return NONE;
    return category?.tags.some(({ id }) => id === movement.tagId) ? movement.tagId : UNAVAILABLE;
  }
  if (!movement.paymentMethodId) return NONE;
  return methods.some(({ id }) => id === movement.paymentMethodId)
    ? movement.paymentMethodId
    : UNAVAILABLE;
}

function describe(key: string, grouping: Grouping, { categories, methods }: Catalog) {
  if (grouping === "tag") {
    for (const category of categories) {
      const tag = category.tags.find(({ id }) => id === key);
      if (!tag) continue;
      const archived = tag.status !== "ACTIVE" || category.status !== "ACTIVE";
      return { name: tag.name, categoryName: category.name, archived };
    }
  }
  const list = grouping === "category" ? categories : grouping === "method" ? methods : [];
  const found = list.find(({ id }) => id === key);
  return { name: found?.name, archived: !!found && found.status !== "ACTIVE" };
}

const names = new Intl.Collator("es");

// de mayor a menor; a igualdad, por nombre y con los grupos sin nombre al final
const order = (a: Group, b: Group) =>
  b.amount - a.amount ||
  Number(!a.name) - Number(!b.name) ||
  names.compare(a.name ?? "", b.name ?? "") ||
  names.compare(a.categoryName ?? "", b.categoryName ?? "");

/** Nada si hay montos de otra moneda: no se pueden sumar. */
export function report(movements: Movement[], catalog: Catalog, query: Query, currency: string) {
  if (movements.some(({ amount }) => amount.currency !== currency)) return undefined;
  const amounts = new Map<string, number>();
  let total = 0;
  for (const movement of movements) {
    if (movement.type !== query.type) continue;
    const key = keyOf(movement, query.grouping, catalog);
    amounts.set(key, (amounts.get(key) ?? 0) + movement.amount.amount);
    total += movement.amount.amount;
  }
  const groups: Group[] = [...amounts].map(([key, amount]) => ({
    key,
    ...describe(key, query.grouping, catalog),
    amount,
    share: total ? Math.round((amount * 1000) / total) / 10 : 0,
  }));
  return { total, groups: groups.sort(order) };
}
