import { useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { ApiError } from "../auth/api";
import { useSession } from "../auth/SessionContext";
import type { Category } from "../categories/rules";
import { formatMoney } from "../movements/money";
import { dayLabel } from "../movements/rules";
import styles from "./proposals.module.css";
import type { Recategorize } from "./rules";

const t = texts.proposals.move;

type Props = {
  proposal: Recategorize;
  categories: Category[];
  familyId: string;
  onClose: () => void;
  /** Cuántos se movieron y cuántos ya no existían. */
  onDone: (moved: number, gone: number) => void;
};

type Result = "moved" | "gone";

export function RecategorizeDialog(props: Props) {
  const { proposal, categories, familyId, onClose, onDone } = props;
  const { session } = useSession();
  const [unchecked, setUnchecked] = useState<ReadonlySet<string>>(new Set());
  // lo ya resuelto no se vuelve a enviar
  const [results, setResults] = useState<Record<string, Result>>({});
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);

  const nameOf = (id: string) => categories.find((one) => one.id === id)?.name ?? "";
  const count = (list: Record<string, Result>, result: Result) =>
    Object.values(list).filter((one) => one === result).length;
  const done = (list: Record<string, Result>) => onDone(count(list, "moved"), count(list, "gone"));
  const toggle = (id: string) =>
    setUnchecked((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  async function submit() {
    const pending = proposal.movements.filter(({ id }) => !unchecked.has(id) && !results[id]);
    if (pending.length === 0) return setError(t.nothing);

    setBusy(true);
    setError(undefined);
    const next = { ...results };
    let failed = 0;
    let stopped: string | undefined;
    for (const { id } of pending) {
      try {
        await session.request(`/api/families/${familyId}/items/${id}/category`, {
          method: "PATCH",
          body: { newCategoryId: proposal.categoryId, newTagId: proposal.tagId },
        });
        next[id] = "moved";
      } catch (failure) {
        const code = errorCode(failure);
        if (code.endsWith(".FINANCIAL_ITEM_NOT_FOUND")) next[id] = "gone";
        // sin conexión o sin destino los demás fallarían igual
        else if (failure instanceof ApiError && failure.kind === "network") {
          stopped = problemText(failure);
        } else if (/\.(CATEGORY|TAG)_/.test(code)) stopped = t.targetGone;
        else failed += 1;
      }
      if (stopped) break;
      setResults({ ...next });
    }
    setTried(true);
    setResults({ ...next });
    if (!stopped && failed === 0) return done(next);
    setBusy(false);
    setError(stopped ?? t.failed(failed));
  }

  return (
    <FormDialog
      title={t.title(proposal.title)}
      dirty={unchecked.size > 0}
      busy={busy}
      error={error}
      submitLabel={tried ? texts.auth.retry : t.move}
      onSubmit={submit}
      // al cerrar, lo ya movido tiene que verse
      onClose={() => (count(results, "moved") > 0 ? done(results) : onClose())}
    >
      <p>{t.hint(nameOf(proposal.categoryId))}</p>
      <ul className={styles.rows}>
        {proposal.movements.map((one) => (
          <li key={one.id}>
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={!unchecked.has(one.id)}
                disabled={!!results[one.id] || busy}
                onChange={() => toggle(one.id)}
              />
              {dayLabel(one.occurredOn)} · {formatMoney(one.amount.amount, one.amount.currency)} ·{" "}
              {nameOf(one.categoryId)}
            </label>
            {results[one.id] && <p>{results[one.id] === "moved" ? t.done : t.gone}</p>}
          </li>
        ))}
      </ul>
    </FormDialog>
  );
}
