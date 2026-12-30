// Reglas portadas de la app (domain/family de FamilyFinAIApp).
import { texts } from "../../shared/i18n/es";
import { emailError } from "../auth/validation";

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

export type Invitation = {
  id: string;
  invitedEmail: string;
  role: Member["role"];
  /** Una vencida sigue pendiente en el backend: la distingue esta fecha. */
  expiresAt: string;
};

export const isExpired = ({ expiresAt }: Pick<Invitation, "expiresAt">, now = Date.now()) =>
  Date.parse(expiresAt) <= now;

/** Primero las vigentes, por vencimiento; al final las vencidas. */
export function inInvitationOrder<T extends Pick<Invitation, "expiresAt">>(
  invitations: T[],
  now = Date.now(),
) {
  return [...invitations].sort(
    (a, b) =>
      Number(isExpired(a, now)) - Number(isExpired(b, now)) ||
      Date.parse(a.expiresAt) - Date.parse(b.expiresAt),
  );
}

export function inviteeError(
  value: string,
  members: Pick<Member, "email">[],
  invitations: Pick<Invitation, "invitedEmail" | "expiresAt">[],
  now = Date.now(),
) {
  const email = value.trim().toLowerCase();
  const invalid = emailError(email);
  if (invalid) return invalid;
  if (email.length > 255) return texts.auth.errors.emailInvalid;
  if (members.some((member) => member.email?.toLowerCase() === email)) {
    return texts.invitations.alreadyMember;
  }
  const pending = invitations.some(
    (one) => one.invitedEmail.toLowerCase() === email && !isExpired(one, now),
  );
  return pending ? texts.invitations.alreadyInvited : undefined;
}

export const shortDate = (value: string) =>
  new Date(value).toLocaleDateString("es-CL", { day: "numeric", month: "long" });
