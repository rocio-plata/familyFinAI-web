// Campos que comparten el formulario de un movimiento y el de una transferencia.
import { type FocusEvent, useId, useRef } from "react";
import { texts } from "../../shared/i18n/es";
import { TextField } from "../../shared/ui/TextField";
import { CategoryIcon } from "../categories/CategoryIcon";
import { type Category, colorOf, inDisplayOrder } from "../categories/rules";
import type { PaymentMethod } from "../payment-methods/types";
import { evaluate, filterAmount, formatMoney, isExpression, resolve } from "./money";
import styles from "./movements.module.css";
import { dayFromNow } from "./rules";

const t = texts.movements.form;

export const FieldProblem = ({ text }: { text?: string }) =>
  text ? <p className={styles.fieldError}>{text}</p> : null;

type AmountProps = {
  value: string;
  currency: string;
  error?: string;
  onChange: (value: string) => void;
};

export function AmountField({ value, currency, error, onChange }: AmountProps) {
  const input = useRef<HTMLInputElement>(null);
  const result = isExpression(value) ? evaluate(value, currency) : undefined;
  const leave = (event: FocusEvent) => {
    // pulsar «+» o «−» no es salir del campo
    if (!event.relatedTarget?.hasAttribute("data-operator")) {
      onChange(resolve(value, currency) ?? value);
    }
  };

  return (
    <>
      <TextField
        ref={input}
        label={t.amount}
        value={value}
        inputMode="decimal"
        autoComplete="off"
        error={error}
        onBlur={leave}
        onChange={(event) => onChange(filterAmount(event.target.value, currency))}
      />
      <div className={styles.operators}>
        {(
          [
            ["+", t.add],
            ["−", t.subtract],
          ] as const
        ).map(([sign, label]) => (
          <button
            key={sign}
            type="button"
            data-operator
            className={styles.action}
            aria-label={label}
            // con el puntero el foco no sale del campo, y el teclado del teléfono no se cierra
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              input.current?.focus();
              onChange(filterAmount(value + sign, currency));
            }}
          >
            {sign}
          </button>
        ))}
        <output>
          {typeof result === "number" &&
            `= ${result < 0 ? "-" : ""}${formatMoney(Math.abs(result), currency)}`}
        </output>
      </div>
    </>
  );
}

/** El problema de un monto ya calculado, o nada. */
export function amountProblem(value: ReturnType<typeof evaluate>) {
  if (value === "tooLarge") return t.amountTooLarge;
  return value === undefined || value <= 0 ? t.amountRequired : undefined;
}

type CategoryProps = {
  /** Todas las de la familia, para que cada una conserve su color. */
  all: Category[];
  offered: Category[];
  value: string;
  empty?: string;
  error?: string;
  onChange: (categoryId: string) => void;
};

export function CategoryPicker({ all, offered, value, empty, error, onChange }: CategoryProps) {
  const name = useId();
  return (
    <fieldset className={styles.group}>
      <legend>{t.category}</legend>
      {empty && offered.length === 0 && <p>{empty}</p>}
      <div className={styles.grid}>
        {offered.map((category) => (
          <label key={category.id} className={styles.choice}>
            <input
              type="radio"
              name={name}
              checked={value === category.id}
              onChange={() => onChange(category.id)}
            />
            <CategoryIcon icon={category.icon} color={colorOf(category, all)} />
            <span>{category.name}</span>
          </label>
        ))}
      </div>
      <FieldProblem text={error} />
    </fieldset>
  );
}

/** Las etiquetas activas de la categoría, más la que ya se tenía. */
export const tagsOf = (category: Category | undefined, keep?: string | null) =>
  inDisplayOrder(category?.tags ?? []).filter((tag) => tag.status === "ACTIVE" || tag.id === keep);

type SelectProps = { value: string; error?: string; onChange: (value: string) => void };

export function TagField({
  tags,
  value,
  error,
  onChange,
}: SelectProps & { tags: Category["tags"] }) {
  const id = useId();
  if (tags.length === 0) return null;
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{t.tag}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t.noTag}</option>
        {tags.map((tag) => (
          <option key={tag.id} value={tag.id}>
            {tag.name}
          </option>
        ))}
      </select>
      <FieldProblem text={error} />
    </div>
  );
}

type MethodProps = SelectProps & { methods: PaymentMethod[]; onRetry?: () => void };

export function MethodField({ methods, value, error, onChange, onRetry }: MethodProps) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{t.method}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{t.chooseMethod}</option>
        {methods.map((method) => (
          <option key={method.id} value={method.id}>
            {method.name}
          </option>
        ))}
      </select>
      <FieldProblem text={error} />
      {onRetry && (
        <button type="button" className={styles.action} onClick={onRetry}>
          {texts.auth.retry}
        </button>
      )}
    </div>
  );
}

export function DateField({ value, error, onChange }: SelectProps) {
  const id = useId();
  const today = dayFromNow(0);
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{t.date}</label>
      <input
        id={id}
        type="date"
        value={value}
        max={today}
        onChange={(event) => onChange(event.target.value)}
      />
      <div className={styles.filters}>
        {(
          [
            [today, t.today],
            [dayFromNow(-1), t.yesterday],
          ] as const
        ).map(([day, label]) => (
          <button
            key={label}
            type="button"
            className={styles.action}
            aria-pressed={value === day}
            onClick={() => onChange(day)}
          >
            {label}
          </button>
        ))}
      </div>
      <FieldProblem text={error} />
    </div>
  );
}

export const dateProblem = (day: string) =>
  !day ? t.dateRequired : day > dayFromNow(0) ? t.futureDate : undefined;

export function NoteField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{t.note}</label>
      <textarea
        id={id}
        value={value}
        maxLength={500}
        rows={3}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

export type Kind = "EXPENSE" | "INCOME" | "TRANSFER";

type KindProps = { value: Kind; transfer: boolean; onChange: (kind: Kind) => void };

export function TypeSelector({ value, transfer, onChange }: KindProps) {
  const options: [Kind, string][] = [
    ["EXPENSE", t.expenseType],
    ["INCOME", t.incomeType],
    ...(transfer ? [["TRANSFER", texts.movements.transfer.type] as [Kind, string]] : []),
  ];
  return (
    <fieldset className={styles.group}>
      <legend className={styles.hidden}>{t.type}</legend>
      <div className={styles.filters}>
        {options.map(([kind, label]) => (
          <button
            key={kind}
            type="button"
            className={styles.action}
            aria-pressed={value === kind}
            onClick={() => onChange(kind)}
          >
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
