// Reglas portadas de la app (domain/family de FamilyFinAIApp).
import { texts } from "../../shared/i18n/es";

const t = texts.family;
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u;

export const NAME_MAX = 60;

/** El problema de un nombre de familia, o nada. `others` son los de las demás familias. */
export function nameError(value: string, others: string[]) {
  const name = value.trim();
  if (!name) return t.nameRequired;
  if (name.length > NAME_MAX) return t.nameTooLong;
  if (EMOJI.test(name)) return t.nameEmoji;
  const same = (other: string) =>
    other.trim().toLocaleLowerCase("es") === name.toLocaleLowerCase("es");
  return others.some(same) ? t.nameTaken : undefined;
}

export type Member = {
  userId: string;
  role: "OWNER" | "MEMBER";
  displayName: string | null;
  email?: string | null;
};

export const memberName = (member: Pick<Member, "displayName">) => member.displayName || t.unnamed;

/** Primero yo, luego Propietarios e Integrantes, por nombre. */
export function inMemberOrder<T extends Pick<Member, "userId" | "role" | "displayName">>(
  members: T[],
  me: string,
) {
  const rank = (member: T) => (member.userId === me ? 0 : member.role === "OWNER" ? 1 : 2);
  return [...members].sort(
    (a, b) => rank(a) - rank(b) || memberName(a).localeCompare(memberName(b), "es"),
  );
}
