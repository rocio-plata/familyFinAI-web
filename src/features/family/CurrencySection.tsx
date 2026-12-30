import { useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { useResource } from "../account/useResource";
import { useSession } from "../auth/SessionContext";
import styles from "./family.module.css";
import type { Outdated } from "./MemberDialog";

const t = texts.family;

type Settings = { currencyLocked: boolean; currencyLockReasons: string[] };

type Props = {
  familyId: string;
  currency: string;
  onChanged: () => void;
  onOutdated: (why: Outdated) => void;
};

function lockedText(reasons: string[]) {
  const movements = reasons.includes("ITEMS_EXIST");
  const budgets = reasons.includes("ACTIVE_BUDGETS_EXIST");
  if (movements && budgets) return t.lockedBoth;
  if (movements) return t.lockedMovements;
  return budgets ? t.lockedBudgets : t.lockedUnknown;
}

/** Solo para el Propietario. */
export function CurrencySection({ familyId, currency, onChanged, onOutdated }: Props) {
  const { data, failed, reload } = useResource<Settings>(`/api/families/${familyId}/settings`);
  const [open, setOpen] = useState(false);

  return (
    <>
      <h2>{t.currencyTitle}</h2>
      <p>{t.currencies[currency] ?? currency}</p>
      {!data && !failed && <p role="status">{t.currencyLoading}</p>}
      {!data && failed && (
        <div role="alert">
          <p>{t.currencyError}</p>
          <button type="button" className={styles.action} onClick={reload}>
            {texts.auth.retry}
          </button>
        </div>
      )}
      {data?.currencyLocked && <p>{lockedText(data.currencyLockReasons)}</p>}
      {data && !data.currencyLocked && (
        <>
          <p>{t.currencyHint}</p>
          <button
            type="button"
            className={styles.action}
            onClick={(event) => {
              event.currentTarget.focus();
              setOpen(true);
            }}
          >
            {t.changeCurrency}
          </button>
        </>
      )}
      {open && (
        <CurrencyDialog
          familyId={familyId}
          currency={currency}
          onClose={() => setOpen(false)}
          onDone={(changed) => {
            setOpen(false);
            reload();
            if (changed) onChanged();
          }}
          onOutdated={(why) => {
            setOpen(false);
            onOutdated(why);
          }}
        />
      )}
    </>
  );
}

type DialogProps = {
  familyId: string;
  currency: string;
  onClose: () => void;
  onDone: (changed: boolean) => void;
  onOutdated: (why: Outdated) => void;
};

function CurrencyDialog({ familyId, currency, onClose, onDone, onOutdated }: DialogProps) {
  const { session } = useSession();
  const [chosen, setChosen] = useState(currency);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function save() {
    if (chosen === currency) return onClose();
    setBusy(true);
    setError(undefined);
    try {
      await session.request(`/api/families/${familyId}/settings/currency`, {
        method: "PATCH",
        body: { newCurrency: chosen },
      });
      onDone(true);
    } catch (failure) {
      setBusy(false);
      const code = errorCode(failure);
      // la sección vuelve a preguntar y explica el motivo
      if (code.endsWith(".CURRENCY_LOCKED")) onDone(false);
      else if (code.endsWith(".INSUFFICIENT_ROLE")) onOutdated("noPermission");
      else if (code.endsWith(".NOT_A_MEMBER")) onOutdated("notMember");
      else setError(problemText(failure));
    }
  }

  return (
    <FormDialog
      title={t.changeCurrency}
      dirty={chosen !== currency}
      busy={busy}
      error={error}
      onSubmit={save}
      onClose={onClose}
    >
      <label className={styles.field}>
        {t.currency}
        <select value={chosen} onChange={(event) => setChosen(event.target.value)}>
          {Object.entries(t.currencies).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </label>
    </FormDialog>
  );
}
