// Reglas portadas de la app (ui/categories de FamilyFinAIApp): deben dar lo mismo que allí.
import { CATEGORY_COLORS } from "./colors";

export type CategoryType = "EXPENSE" | "INCOME";
type Status = "ACTIVE" | "DEPRECATED";

export type Tag = { id: string; name: string; status: Status; displayOrder: number };

export type Category = {
  id: string;
  type: CategoryType;
  name: string;
  icon?: string | null;
  color?: string | null;
  status: Status;
  deprecatedAt?: string | null;
  displayOrder: number;
  tags: Tag[];
};

// `sort` es estable: en los empates queda el orden del backend
export const inDisplayOrder = <T extends { displayOrder: number }>(list: T[]) =>
  [...list].sort((a, b) => a.displayOrder - b.displayOrder);

const normalize = (text: string) =>
  text.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Por nombre o etiqueta. En una activa, las etiquetas que se ven; en una archivada, todas. */
export function matches(category: Category, query: string) {
  const needle = normalize(query);
  const tags =
    category.status === "ACTIVE"
      ? category.tags.filter((tag) => tag.status === "ACTIVE")
      : category.tags;
  return [category, ...tags].some(({ name }) => normalize(name).includes(needle));
}

/** `all` en orden de gestión: el respaldo depende de la posición dentro del tipo. */
export function colorOf(category: Category, all: Category[]): string {
  const chosen = CATEGORY_COLORS.find(({ key }) => key === category.color);
  if (chosen) return chosen.key;
  const position = all
    .filter(({ type }) => type === category.type)
    .findIndex(({ id }) => id === category.id);
  return CATEGORY_COLORS[Math.max(position, 0) % CATEGORY_COLORS.length]?.key ?? "sage";
}

const month = new Intl.DateTimeFormat("es", { month: "short", year: "numeric" });

export const shortMonth = (date: string) => month.format(new Date(date));

/** El orden tal como lo aplica el backend: primero las enviadas y después el resto, en su orden. */
export function withOrder<T extends { id: string; displayOrder: number }>(
  list: T[],
  ids: string[],
): T[] {
  const rest = inDisplayOrder(list)
    .map(({ id }) => id)
    .filter((id) => !ids.includes(id));
  const order = [...ids, ...rest];
  return list.map((item) => ({ ...item, displayOrder: order.indexOf(item.id) }));
}

export function moved(ids: string[], from: number, to: number): string[] {
  const next = [...ids];
  const taken = next.splice(from, 1);
  next.splice(Math.max(to, 0), 0, ...taken);
  return next;
}
