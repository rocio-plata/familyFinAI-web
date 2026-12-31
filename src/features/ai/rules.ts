import type { CategoryType } from "../categories/rules";

/** Lo que propone la IA. Nada de esto es un movimiento hasta confirmarlo. */
export type Suggestion = {
  id: string;
  source: "TEXT" | "RECEIPT";
  type: CategoryType;
  amount: { amount: number; currency: string };
  categoryId: string | null;
  tagId: string | null;
  occurredOn: string;
  title: string | null;
  confidence: number;
  expiresAt: string;
  rawInput?: string;
  merchantName?: string;
  transfer: { direction: "OUT" | "IN"; counterpartFamilyId: string | null } | null;
};

export type Usage = { limit: number; remaining: number; resetsAt: string };

export const MAX_TEXT = 500;

/** Sin las vencidas y con la más reciente primero: todas duran lo mismo. */
export const pendingOf = (list: Suggestion[], now = new Date()) =>
  list
    .filter(({ expiresAt }) => Date.parse(expiresAt) > now.getTime())
    .sort((a, b) => Date.parse(b.expiresAt) - Date.parse(a.expiresAt));

export function timeLeft(expiresAt: string, now = new Date()) {
  const minutes = Math.ceil((Date.parse(expiresAt) - now.getTime()) / 60_000);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h`;
}
