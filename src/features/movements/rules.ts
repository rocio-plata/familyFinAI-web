import { texts } from "../../shared/i18n/es";
import type { CategoryType } from "../categories/rules";

export type Movement = {
  id: string;
  type: CategoryType;
  amount: { amount: number; currency: string };
  categoryId: string;
  tagId?: string | null;
  title: string;
  note?: string | null;
  recordedBy: string;
  occurredOn: string;
  createdAt: string;
  paymentMethodId?: string | null;
  transfer?: TransferLink | null;
};

export type TransferLink = {
  id: string;
  direction: "OUT" | "IN";
  counterpartFamilyName: string;
  /** Solo para quien pertenece a las dos. */
  counterpartFamilyId: string | null;
  /** Las dos partes siguen unidas. */
  linked: boolean;
  canManage: boolean;
  /** La otra familia se eliminó: solo queda su nombre. */
  counterpartFamilyDeleted?: boolean;
};

/** El nombre de la otra familia, que puede ya no existir. */
export const counterpartName = (transfer: TransferLink) =>
  transfer.counterpartFamilyDeleted
    ? texts.movements.transfer.deletedFamily(transfer.counterpartFamilyName)
    : transfer.counterpartFamilyName;

// un mes es «AAAA-MM» y todo se calcula en la hora del navegador
const key = (year: number, month: number) => `${year}-${String(month + 1).padStart(2, "0")}`;
const parts = (month: string) => month.split("-").map(Number) as [number, number];

export const currentMonth = (today = new Date()) => key(today.getFullYear(), today.getMonth());

export function shiftMonth(month: string, by: number) {
  const [year, number] = parts(month);
  const date = new Date(year, number - 1 + by, 1);
  return key(date.getFullYear(), date.getMonth());
}

/** El de la dirección, salvo que falte, esté mal escrito o sea futuro. */
export function monthFromParam(value: string | null, today = new Date()) {
  const current = currentMonth(today);
  return value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && value <= current ? value : current;
}

export function monthRange(month: string) {
  const [year, number] = parts(month);
  return {
    from: new Date(year, number - 1, 1).toISOString(),
    to: new Date(year, number, 0, 23, 59, 59, 999).toISOString(),
  };
}

const monthName = new Intl.DateTimeFormat("es", { month: "long", year: "numeric" });
const dayName = new Intl.DateTimeFormat("es", { weekday: "long", day: "numeric", month: "long" });

export function monthLabel(month: string) {
  const [year, number] = parts(month);
  return monthName.format(new Date(year, number - 1, 1));
}

export const dayLabel = (date: string) => dayName.format(new Date(date));

const signed = ({ type, amount }: Movement) => (type === "INCOME" ? amount.amount : -amount.amount);

export function totals(movements: Movement[]) {
  const sum = (type: CategoryType) =>
    movements
      .filter((movement) => movement.type === type)
      .reduce((total, { amount }) => total + amount.amount, 0);
  const income = sum("INCOME");
  const expense = sum("EXPENSE");
  return { income, expense, balance: income - expense };
}

export function byDay(movements: Movement[]) {
  const day = (movement: Movement) => new Date(movement.occurredOn).setHours(0, 0, 0, 0);
  const sorted = [...movements].sort(
    (a, b) => day(b) - day(a) || Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
  const days: { day: number; date: string; items: Movement[]; subtotal: number }[] = [];
  for (const movement of sorted) {
    let last = days.at(-1);
    if (last?.day !== day(movement)) {
      last = { day: day(movement), date: movement.occurredOn, items: [], subtotal: 0 };
      days.push(last);
    }
    last.items.push(movement);
    last.subtotal += signed(movement);
  }
  return days;
}

const two = (value: number) => String(value).padStart(2, "0");

/** «AAAA-MM-DD» del día que está a `offset` días de hoy. */
export function dayFromNow(offset: number, now = new Date()) {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  return `${key(date.getFullYear(), date.getMonth())}-${two(date.getDate())}`;
}

/** Como la app: hoy con la hora actual y otro día a las 12:00, para que no cambie con la zona. */
export function occurredOn(day: string, now = new Date()) {
  if (day === dayFromNow(0, now)) return now.toISOString();
  const [year, month, date] = day.split("-").map(Number) as [number, number, number];
  return new Date(year, month - 1, date, 12).toISOString();
}

/** «AAAA-MM-DD» del día, en la hora del navegador. */
export const dayOf = (date: string) => dayFromNow(0, new Date(date));
