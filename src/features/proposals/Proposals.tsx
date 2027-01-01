import { useEffect, useId, useRef, useState } from "react";
import { texts } from "../../shared/i18n/es";
import { useResource } from "../account/useResource";
import styles from "../ai/ai.module.css";
import { useSession } from "../auth/SessionContext";
import type { Budget } from "../budgets/rules";
import type { Category } from "../categories/rules";
import { MovementFormDialog } from "../movements/MovementFormDialog";
import { amountText, formatMoney } from "../movements/money";
import movementStyles from "../movements/movements.module.css";
import {
  currentMonth,
  dayFromNow,
  type Movement,
  monthLabel,
  monthRange,
  shiftMonth,
} from "../movements/rules";
import { TransferFormDialog } from "../movements/TransferFormDialog";
import { BudgetPlanDialog } from "./BudgetPlanDialog";
import { dismiss, notDismissed } from "./dismissed";
import { RecategorizeDialog } from "./RecategorizeDialog";
import {
  type BudgetPlan,
  budgetPlan,
  missing,
  type Proposal,
  type Recategorize,
  recategorizations,
} from "./rules";

type Card = Proposal | BudgetPlan | Recategorize;

const t = texts.proposals;

type Props = {
  familyId: string;
  currency: string;
  /** Cambia al registrar algo en la página: hay que volver a calcular. */
  changes: number;
  /** Con el aviso de lo que se hizo. */
  onSaved: (message: string) => void;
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
  const budgets = useResource<Budget[]>(`${base}/budgets?period=${month}`);
  const nextBudgets = useResource<Budget[]>(`${base}/budgets?period=${shiftMonth(month, 1)}`);
  const all = [current, last, second, third, categories, budgets, nextBudgets];
  const failed = all.some((one) => one.failed);
  const reload = () => {
    for (const one of all) one.reload();
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: solo al registrar algo
  useEffect(() => {
    if (changes > 0) reload();
  }, [changes]);

  const [list, setList] = useState<Card[]>();
  const [dismissals, setDismissals] = useState(0);
  const [registering, setRegistering] = useState<Card>();

  // biome-ignore lint/correctness/useExhaustiveDependencies: `dismissals` obliga a leerlos de nuevo
  useEffect(() => {
    if (!current.data || !last.data || !second.data || !third.data || !categories.data) return;
    let latest = true;
    // sin los presupuestos de un mes se muestra lo demás
    if (!(budgets.data || budgets.failed) || !(nextBudgets.data || nextBudgets.failed)) return;
    const input = {
      today,
      current: current.data,
      previous: [last.data, second.data, third.data],
      categories: categories.data,
      currency,
    };
    const plan = budgetPlan({
      ...input,
      budgets: { current: budgets.data, next: nextBudgets.data },
    });
    const found = [...missing(input), ...(plan ? [plan] : []), ...recategorizations(input)];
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
    budgets.data,
    budgets.failed,
    nextBudgets.data,
    nextBudgets.failed,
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
          {list.map((one) => {
            const { text, action, name, discardName } = cardOf(one, currency, categories.data);
            return (
              <li key={one.key}>
                <p className={styles.sentence}>{text}</p>
                <div className={styles.buttons}>
                  <button
                    type="button"
                    className={movementStyles.action}
                    aria-label={name}
                    onClick={(event) => {
                      // Safari no enfoca al pulsar, y el diálogo devuelve el foco a quien lo tenía
                      event.currentTarget.focus();
                      setRegistering(one);
                    }}
                  >
                    {action}
                  </button>
                  <button
                    type="button"
                    className={movementStyles.action}
                    aria-label={discardName}
                    onClick={() => void discard(one.key)}
                  >
                    {t.discard}
                  </button>
                </div>
              </li>
            );
          })}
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
            onSaved(texts.ai.saved);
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
            onSaved(texts.movements.transfer.saved);
          }}
        />
      )}
      {registering?.kind === "budgets" && categories.data && (
        <BudgetPlanDialog
          plan={registering}
          categories={categories.data}
          familyId={familyId}
          currency={currency}
          onClose={() => {
            close();
            // pudo crearlos otra persona mientras tanto
            reload();
          }}
          onDone={(created, existing) => {
            close();
            reload();
            onSaved(t.plan.created(created, existing));
          }}
        />
      )}
      {registering?.kind === "recategorize" && categories.data && (
        <RecategorizeDialog
          proposal={registering}
          categories={categories.data}
          familyId={familyId}
          onClose={() => {
            close();
            // la categoría de destino pudo archivarse mientras tanto
            reload();
          }}
          onDone={(moved, gone) => {
            close();
            reload();
            onSaved(t.move.moved(moved, gone));
          }}
        />
      )}
    </section>
  );
}

function cardOf(one: Card, currency: string, categories: Category[] = []) {
  if (one.kind === "recategorize") {
    const target = categories.find(({ id }) => id === one.categoryId)?.name ?? "";
    return {
      text: t.move.sentence(one.title, one.movements.length, target),
      action: t.move.move,
      name: t.move.moveOf(one.title),
      discardName: t.move.discardOf(one.title),
    };
  }
  if (one.kind === "budgets") {
    const month = monthLabel(one.month);
    return {
      text: t.plan.sentence(month, one.items.length),
      action: t.plan.review,
      name: t.plan.reviewOf(month),
      discardName: t.plan.discardOf(month),
    };
  }
  const amount = formatMoney(one.amount, currency);
  return {
    text:
      one.kind === "expense"
        ? t.expense(one.title, amount, one.usualDay)
        : t.transfer(one.title, amount, one.counterpartFamilyName, one.usualDay),
    action: t.register,
    name: t.registerOf(one.title),
    discardName: t.discardOf(one.title),
  };
}
