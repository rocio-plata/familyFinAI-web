import { type ReactNode, useEffect, useId, useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { useSession } from "../auth/SessionContext";
import type { Category } from "../categories/rules";
import { amountText, evaluate, filterAmount } from "../movements/money";
import { monthLabel } from "../movements/rules";
import styles from "./budgets.module.css";
import { type Budget, isEditable } from "./rules";

const t = texts.budgets;

export type Open = { kind: "create" } | { kind: "change" | "remove"; budget: Budget; name: string };

/** Cómo terminó; con `failed`, la lista ya había cambiado. */
export type Result = { text: string; failed?: boolean };

type Props = {
  open: Open;
  familyId: string;
  month: string;
  currency: string;
  /** Las de gasto activas sin presupuesto en el mes. */
  available: Category[];
  onClose: () => void;
  onDone: (result: Result) => void;
};

/** Lo que el backend rechaza porque la lista ya cambió: se cierra y se vuelve a pedir. */
function changed(failure: unknown) {
  const code = errorCode(failure);
  if (code.endsWith(".DUPLICATE_BUDGET")) return t.duplicate;
  if (code.endsWith(".BUDGET_NOT_FOUND")) return t.missing;
  return /\.CATEGORY_(NOT_ACTIVE|NOT_FOUND|NOT_EXPENSE)$/.test(code) ? t.categoryGone : undefined;
}

export function BudgetDialog(props: Props) {
  const { open, familyId, month, currency, available, onClose, onDone } = props;
  const { session } = useSession();
  const initial =
    open.kind === "create" ? "" : amountText(open.budget.limitAmount.amount, currency);
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState(initial);
  const [errors, setErrors] = useState<{ category?: string; amount?: string }>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const categoryId = useId();
  const removing = open.kind === "remove";
  const dirty = !removing && (category !== "" || amount !== initial);

  // recargar o cerrar la pestaña con algo escrito avisa antes
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  async function submit() {
    const value = evaluate(amount, currency);
    if (!removing) {
      const found = {
        category: open.kind === "create" && !category ? t.categoryError : undefined,
        amount: typeof value !== "number" || value <= 0 ? t.amountError : undefined,
      };
      setErrors(found);
      if (found.category || found.amount) return;
    }
    // el mes pudo pasar mientras el diálogo estaba abierto
    if (!isEditable(month)) return setError(t.past);
    setBusy(true);
    setError(undefined);
    const base = `/api/families/${familyId}/budgets`;
    try {
      if (open.kind === "create") {
        const body = { categoryId: category, period: month, amount: value };
        await session.request(base, { method: "POST", body });
      } else if (open.kind === "change") {
        await session.request(`${base}/${open.budget.id}`, {
          method: "PATCH",
          body: { amount: value },
        });
      } else {
        await session.request(`${base}/${open.budget.id}`, { method: "DELETE" });
      }
      onDone({ text: removing ? t.removed : t.saved });
    } catch (failure) {
      const closed = changed(failure);
      if (closed) return onDone({ text: closed, failed: true });
      setBusy(false);
      setError(
        errorCode(failure).endsWith(".CURRENCY_MISMATCH") ? t.otherCurrency : problemText(failure),
      );
    }
  }

  const form = (title: string, submitLabel: string | null | undefined, children: ReactNode) => (
    <FormDialog
      title={title}
      dirty={dirty}
      busy={busy}
      error={error}
      submitLabel={submitLabel}
      onSubmit={submit}
      onClose={onClose}
    >
      {children}
    </FormDialog>
  );

  if (open.kind === "remove") {
    return form(t.removeOf(open.name), t.remove, <p>{t.removeMessage(open.name)}</p>);
  }

  const creating = open.kind === "create";
  const nothing = creating && available.length === 0;
  return form(
    `${creating ? t.create : t.changeOf(open.name)} · ${monthLabel(month)}`,
    nothing ? null : undefined,
    nothing ? (
      <p>{t.noCategories}</p>
    ) : (
      <>
        {creating && (
          <div className={styles.field}>
            <label htmlFor={categoryId}>{t.category}</label>
            <select
              id={categoryId}
              value={category}
              aria-invalid={!!errors.category}
              aria-describedby={errors.category ? `${categoryId}-error` : undefined}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="">{t.choose}</option>
              {available.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            {errors.category && (
              <p id={`${categoryId}-error`} className={styles.fieldError}>
                {errors.category}
              </p>
            )}
          </div>
        )}
        <TextField
          label={t.amount}
          inputMode="decimal"
          autoComplete="off"
          value={amount}
          error={errors.amount}
          // un solo número: sin las sumas de los movimientos
          onChange={(event) =>
            setAmount(filterAmount(event.target.value.replace(/[+\-−]/g, ""), currency))
          }
        />
      </>
    ),
  );
}
