import { useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { ApiError } from "../auth/api";
import { useSession } from "../auth/SessionContext";
import { isEditable } from "../budgets/rules";
import type { Category } from "../categories/rules";
import { amountText, evaluate, filterAmount } from "../movements/money";
import { monthLabel } from "../movements/rules";
import styles from "./proposals.module.css";
import type { BudgetPlan } from "./rules";

const t = texts.proposals.plan;

type Row = {
  categoryId: string;
  name: string;
  suggested: string;
  amount: string;
  included: boolean;
  /** Lo que ya está resuelto no se vuelve a enviar. */
  result?: "created" | "exists";
  problem?: string;
};

type Props = {
  plan: BudgetPlan;
  categories: Category[];
  familyId: string;
  currency: string;
  onClose: () => void;
  /** Cuántos se crearon y cuántos ya existían. */
  onDone: (created: number, existing: number) => void;
};

export function BudgetPlanDialog(props: Props) {
  const { plan, categories, familyId, currency, onClose, onDone } = props;
  const { session } = useSession();
  const [rows, setRows] = useState<Row[]>(() =>
    plan.items.map(({ categoryId, limit }) => {
      const suggested = amountText(limit, currency);
      const name = categories.find(({ id }) => id === categoryId)?.name ?? "";
      return { categoryId, name, suggested, amount: suggested, included: true };
    }),
  );
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);

  const count = (list: Row[], result: Row["result"]) =>
    list.filter((row) => row.result === result).length;
  const dirty = rows.some((row) => !row.result && (!row.included || row.amount !== row.suggested));
  const change = (categoryId: string, next: Partial<Row>) =>
    setRows((now) => now.map((row) => (row.categoryId === categoryId ? { ...row, ...next } : row)));
  // al cerrar, lo ya creado tiene que verse
  const close = () => {
    if (count(rows, "created") > 0) onDone(count(rows, "created"), count(rows, "exists"));
    else onClose();
  };

  async function submit() {
    const next = rows.map((row) => ({ ...row, problem: undefined as string | undefined }));
    const pending = next.filter((row) => row.included && !row.result);
    for (const row of pending) {
      const value = evaluate(row.amount, currency);
      if (typeof value !== "number" || value <= 0) row.problem = texts.budgets.amountError;
    }
    setRows(next);
    if (pending.length === 0) return setError(t.nothing);
    if (pending.some((row) => row.problem)) return setError(undefined);
    // el mes pudo pasar con el diálogo abierto
    if (!isEditable(plan.month)) return setError(texts.budgets.past);

    setBusy(true);
    setError(undefined);
    const failed: string[] = [];
    let stopped: string | undefined;
    for (const row of pending) {
      const body = {
        categoryId: row.categoryId,
        period: plan.month,
        amount: evaluate(row.amount, currency),
      };
      try {
        await session.request(`/api/families/${familyId}/budgets`, { method: "POST", body });
        row.result = "created";
      } catch (failure) {
        const code = errorCode(failure);
        if (code.endsWith(".DUPLICATE_BUDGET")) row.result = "exists";
        // sin conexión o con otra moneda los demás fallarían igual
        else if (failure instanceof ApiError && failure.kind === "network") {
          stopped = problemText(failure);
        } else if (code.endsWith(".CURRENCY_MISMATCH")) stopped = texts.budgets.otherCurrency;
        else {
          failed.push(row.name);
          row.problem = code.includes(".CATEGORY_") ? texts.budgets.categoryGone : t.notCreated;
        }
      }
      if (stopped) break;
      setRows([...next]);
    }
    setTried(true);
    setRows([...next]);
    if (!stopped && failed.length === 0) {
      return onDone(count(next, "created"), count(next, "exists"));
    }
    setBusy(false);
    setError(stopped ?? t.failed(failed.join(", ")));
  }

  return (
    <FormDialog
      title={t.title(monthLabel(plan.month))}
      dirty={dirty}
      busy={busy}
      error={error}
      submitLabel={tried ? texts.auth.retry : t.create}
      onSubmit={submit}
      onClose={close}
    >
      <p>{t.hint}</p>
      <ul className={styles.rows}>
        {rows.map((row) => (
          <li key={row.categoryId}>
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={row.included}
                disabled={!!row.result || busy}
                onChange={(event) =>
                  change(row.categoryId, { included: event.target.checked, problem: undefined })
                }
              />
              {row.name}
            </label>
            {row.result ? (
              <p>{row.result === "created" ? t.done : t.exists}</p>
            ) : (
              <TextField
                label={t.limitOf(row.name)}
                inputMode="decimal"
                autoComplete="off"
                disabled={!row.included || busy}
                value={row.amount}
                error={row.problem}
                onChange={(event) =>
                  change(row.categoryId, {
                    // un solo número: sin las sumas de los movimientos
                    amount: filterAmount(event.target.value.replace(/[+\-−]/g, ""), currency),
                    problem: undefined,
                  })
                }
              />
            )}
          </li>
        ))}
      </ul>
    </FormDialog>
  );
}
