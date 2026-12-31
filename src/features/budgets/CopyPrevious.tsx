import { useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { useResource } from "../account/useResource";
import { useSession } from "../auth/SessionContext";
import movementStyles from "../movements/movements.module.css";
import { shiftMonth } from "../movements/rules";
import type { Result } from "./BudgetDialogs";
import { type Budget, isEditable } from "./rules";

const t = texts.budgets;

type Props = {
  familyId: string;
  month: string;
  onStart: () => void;
  /** Con `changed`, hay que volver a pedir los presupuestos. */
  onDone: (result: Result, changed: boolean) => void;
};

/** Para un mes editable y vacío: se ofrece solo si el anterior tiene presupuestos. */
export function CopyPrevious({ familyId, month, onStart, onDone }: Props) {
  const { session } = useSession();
  const base = `/api/families/${familyId}/budgets`;
  const previous = useResource<Budget[]>(`${base}?period=${shiftMonth(month, -1)}`);
  const [busy, setBusy] = useState(false);
  if (!previous.data?.length) return null;

  async function copy() {
    if (busy) return;
    onStart();
    if (!isEditable(month)) return onDone({ text: t.past, failed: true }, false);
    setBusy(true);
    try {
      const { omittedArchivedCount } = (await session.request(`${base}/copy-previous`, {
        method: "POST",
        body: { period: month },
      })) as { omittedArchivedCount: number };
      onDone({ text: t.copied(omittedArchivedCount) }, true);
    } catch (failure) {
      const code = errorCode(failure);
      const closed = code.endsWith(".NO_BUDGETS_TO_COPY")
        ? t.nothingToCopy
        : code.endsWith(".BUDGET_PERIOD_NOT_EMPTY")
          ? t.notEmpty
          : undefined;
      const text = code.endsWith(".CURRENCY_MISMATCH") ? t.copyCurrency : problemText(failure);
      if (closed) previous.reload();
      onDone({ text: closed ?? text, failed: true }, !!closed);
    }
    setBusy(false);
  }

  return (
    <button type="button" className={movementStyles.action} aria-disabled={busy} onClick={copy}>
      {busy ? t.copying : t.copy}
    </button>
  );
}
