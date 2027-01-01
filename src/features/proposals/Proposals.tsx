import { useEffect, useId, useRef, useState } from "react";
import { texts } from "../../shared/i18n/es";
import { useResource } from "../account/useResource";
import styles from "../ai/ai.module.css";
import { useSession } from "../auth/SessionContext";
import type { Category } from "../categories/rules";
import { MovementFormDialog } from "../movements/MovementFormDialog";
import { amountText, formatMoney } from "../movements/money";
import movementStyles from "../movements/movements.module.css";
import {
  currentMonth,
  dayFromNow,
  type Movement,
  monthRange,
  shiftMonth,
} from "../movements/rules";
import { TransferFormDialog } from "../movements/TransferFormDialog";
import { dismiss, notDismissed } from "./dismissed";
import { missing, type Proposal } from "./rules";

const t = texts.proposals;

type Props = {
  familyId: string;
  currency: string;
  /** Cambia al registrar algo en la página: hay que volver a calcular. */
  changes: number;
  onSaved: (transfer: boolean) => void;
};

export function Proposals({ familyId, currency, changes, onSaved }: Props) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const { state } = useSession();
  const userId = state.status === "signedIn" ? state.userId : "";
  const today = dayFromNow(0);
  const month = currentMonth();
  const base = `/api/families/${familyId}`;
  const items = (back: number) =>
    `${base}/items?${new URLSearchParams(monthRange(shiftMonth(month, -back)))}`;
  const current = useResource<Movement[]>(items(0));
  const last = useResource<Movement[]>(items(1));
  const second = useResource<Movement[]>(items(2));
  const third = useResource<Movement[]>(items(3));
  const categories = useResource<Category[]>(`${base}/categories?includeDeprecated=true`);
  const all = [current, last, second, third, categories];
  const failed = all.some((one) => one.failed);
  const reload = () => {
    for (const one of all) one.reload();
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: solo al registrar algo
  useEffect(() => {
    if (changes > 0) reload();
  }, [changes]);

  const [list, setList] = useState<Proposal[]>();
  const [dismissals, setDismissals] = useState(0);
  const [registering, setRegistering] = useState<Proposal>();

  // biome-ignore lint/correctness/useExhaustiveDependencies: `dismissals` obliga a leerlos de nuevo
  useEffect(() => {
    if (!current.data || !last.data || !second.data || !third.data || !categories.data) return;
    let latest = true;
    const found = missing({
      today,
      current: current.data,
      previous: [last.data, second.data, third.data],
      categories: categories.data,
      currency,
    });
    void notDismissed(found, userId, familyId, today).then((next) => {
      if (latest) setList(next);
    });
    return () => {
      latest = false;
    };
  }, [
    current.data,
    last.data,
    second.data,
    third.data,
    categories.data,
    currency,
    today,
    userId,
    familyId,
    dismissals,
  ]);

  const close = () => setRegistering(undefined);

  async function discard(key: string) {
    await dismiss(userId, familyId, key, today);
    setDismissals((count) => count + 1);
    // la tarjeta desaparece con el foco dentro
    heading.current?.focus();
  }

  return (
    <section className={styles.form} aria-labelledby={id}>
      <h2 id={id} ref={heading} tabIndex={-1}>
        {t.title}
      </h2>
      {!list && !failed && <p role="status">{t.loading}</p>}
      {failed && (
        <>
          <p role="status">{t.failed}</p>
          <button type="button" className={movementStyles.action} onClick={reload}>
            {texts.auth.retry}
          </button>
        </>
      )}
      {list?.length === 0 && <p>{t.none}</p>}
      {list && list.length > 0 && (
        <ul className={styles.list}>
          {list.map((one) => (
            <li key={one.key}>
              <p className={styles.sentence}>{sentence(one, currency)}</p>
              <div className={styles.buttons}>
                <button
                  type="button"
                  className={movementStyles.action}
                  aria-label={t.registerOf(one.title)}
                  onClick={(event) => {
                    // Safari no enfoca al pulsar, y el diálogo devuelve el foco a quien lo tenía
                    event.currentTarget.focus();
                    setRegistering(one);
                  }}
                >
                  {t.register}
                </button>
                <button
                  type="button"
                  className={movementStyles.action}
                  aria-label={t.discardOf(one.title)}
                  onClick={() => void discard(one.key)}
                >
                  {t.discard}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {registering?.kind === "expense" && (
        <MovementFormDialog
          familyId={familyId}
          currency={currency}
          proposal={{
            type: "EXPENSE",
            amount: amountText(registering.amount, currency),
            concept: registering.title,
            categoryId: registering.categoryId,
            tagId: registering.tagId ?? "",
            methodId: registering.methodId ?? "",
          }}
          onClose={close}
          onStale={reload}
          onSaved={() => {
            close();
            onSaved(false);
          }}
        />
      )}
      {registering?.kind === "transfer" && (
        <TransferFormDialog
          familyId={familyId}
          currency={currency}
          copyOf={registering.transferId}
          onClose={close}
          onStale={reload}
          onSaved={() => {
            close();
            onSaved(true);
          }}
        />
      )}
    </section>
  );
}

function sentence(one: Proposal, currency: string) {
  const amount = formatMoney(one.amount, currency);
  return one.kind === "expense"
    ? t.expense(one.title, amount, one.usualDay)
    : t.transfer(one.title, amount, one.counterpartFamilyName, one.usualDay);
}
