// Reglas portadas de la app (ReportCalculator): deben dar las mismas cifras.
import { type Category, type CategoryType, inDisplayOrder } from "../categories/rules";
import type { Movement } from "../movements/rules";
import type { PaymentMethod } from "../payment-methods/types";

export type Grouping = "category" | "tag" | "method";
/** Vacío no acota. `NONE` es «Sin etiqueta» o «Sin medio de pago». */
export type Filters = { categories: string[]; tags: string[]; methods: string[] };
export const NO_FILTERS: Filters = { categories: [], tags: [], methods: [] };
export type Query = { type: CategoryType; grouping: Grouping; filters: Filters };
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

/** Dentro de un filtro basta coincidir con un valor; entre filtros deben cumplirse todos. */
export function matching(movements: Movement[], { type, filters }: Query) {
  const passes = (chosen: string[], value: string) => !chosen.length || chosen.includes(value);
  return movements.filter(
    (one) =>
      one.type === type &&
      passes(filters.categories, one.categoryId) &&
      passes(filters.tags, one.tagId || NONE) &&
      passes(filters.methods, one.paymentMethodId || NONE),
  );
}

export type Option = { id: string; name?: string; categoryName?: string; archived: boolean };

const known = (id: string, list: { id: string }[]) => list.some((one) => one.id === id);

/** Sin lo que ya no existe en los catálogos. */
export function existing(filters: Filters, { categories, methods }: Catalog): Filters {
  const tags = categories.flatMap((category) => category.tags);
  return {
    categories: filters.categories.filter((id) => known(id, categories)),
    tags: filters.tags.filter((id) => id === NONE || known(id, tags)),
    methods: filters.methods.filter((id) => id === NONE || known(id, methods)),
  };
}

/**
 * Lo activo, lo archivado que tenga montos en lo que se muestra y lo ya elegido, con lo archivado al
 * final. Con categorías elegidas, solo sus etiquetas.
 */
export function filterOptions(
  type: CategoryType,
  filters: Filters,
  { categories, methods }: Catalog,
  shown: Movement[],
) {
  const used = shown.filter((one) => one.type === type);
  const usedIds = new Set(used.flatMap((one) => [one.categoryId, one.tagId, one.paymentMethodId]));
  const offered = (chosen: string[], list: Option[]) =>
    list
      .filter(({ id, archived }) => !archived || chosen.includes(id) || usedIds.has(id))
      .sort((a, b) => Number(a.archived) - Number(b.archived));
  const ofType = inDisplayOrder(categories.filter((category) => category.type === type));
  const none: Option = { id: NONE, archived: false };
  return {
    categories: offered(
      filters.categories,
      ofType.map(({ id, name, status }) => ({ id, name, archived: status !== "ACTIVE" })),
    ),
    tags: [
      ...offered(
        filters.tags,
        ofType
          .filter(({ id }) => !filters.categories.length || filters.categories.includes(id))
          .flatMap((category) =>
            inDisplayOrder(category.tags).map(({ id, name, status }) => ({
              id,
              name,
              categoryName: category.name,
              archived: status !== "ACTIVE" || category.status !== "ACTIVE",
            })),
          ),
      ),
      none,
    ],
    methods: [
      ...offered(
        filters.methods,
        methods.map(({ id, name, status }) => ({ id, name, archived: status !== "ACTIVE" })),
      ),
      none,
    ],
  };
}

/** Nada si hay montos de otra moneda: no se pueden sumar. */
export function report(movements: Movement[], catalog: Catalog, query: Query, currency: string) {
  if (movements.some(({ amount }) => amount.currency !== currency)) return undefined;
  const amounts = new Map<string, number>();
  let total = 0;
  for (const movement of matching(movements, query)) {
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
  const filteredOut = !groups.length && movements.some(({ type }) => type === query.type);
  return { total, groups: groups.sort(order), filteredOut };
}
