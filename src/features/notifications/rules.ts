// Reglas portadas de la app (domain/notifications de FamilyFinAIApp).

type Base = {
  id: string;
  createdAt: string;
  isRead: boolean;
  family: { id: string; name: string };
  actor?: { displayName: string | null } | null;
};

export type Invitation = {
  id: string;
  role: "OWNER" | "MEMBER";
  status: string;
  expiresAt: string;
};

export type AppNotification = Base &
  (
    | { type: "INVITATION_RECEIVED"; invitation: Invitation }
    | { type: "INVITATION_ACCEPTED" | "INVITATION_DECLINED" }
  );

const KNOWN = ["INVITATION_RECEIVED", "INVITATION_ACCEPTED", "INVITATION_DECLINED"];

/** Las de tipo conocido, de la más reciente a la más antigua. */
export function shown(items: AppNotification[]) {
  return items
    .filter(({ type }) => KNOWN.includes(type))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

/** El estado de una invitación; una pendiente cuyo plazo ya pasó está vencida. */
export function stateOf({ status, expiresAt }: Invitation, now = Date.now()) {
  return status === "PENDING" && Date.parse(expiresAt) <= now ? "EXPIRED" : status;
}

export const moment = (value: string) =>
  new Date(value).toLocaleString("es-CL", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

/** Une dos tandas sin repetir; de una repetida queda la recibida después. */
export function merged(current: AppNotification[], incoming: AppNotification[]) {
  const byId = new Map([...current, ...incoming].map((item) => [item.id, item]));
  return [...byId.values()];
}

/** Una respuesta sin leer: la única que se marca a mano. */
export const isUnreadAnswer = (item: AppNotification) =>
  item.type !== "INVITATION_RECEIVED" && !item.isRead;
