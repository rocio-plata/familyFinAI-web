import { useEffect, useId } from "react";
import { Link } from "react-router";
import { texts } from "../../shared/i18n/es";
import { useResource } from "../account/useResource";
import type { Budget } from "../budgets/rules";
import type { Category } from "../categories/rules";
import { formatMoney } from "../movements/money";
import movementStyles from "../movements/movements.module.css";
import { currentMonth, type Movement, monthRange, shiftMonth } from "../movements/rules";
import styles from "./ai.module.css";
import { type Highlight, highlights } from "./highlights";

const t = texts.ai.highlights;
const decimal = new Intl.NumberFormat("es", { maximumFractionDigits: 1 });
const day = new Intl.DateTimeFormat("es", { day: "numeric", month: "long" });

type Props = { familyId: string; currency: string; changes: number };

export function MonthHighlights({ familyId, currency, changes }: Props) {
  const id = useId();
  const today = new Date();
  const month = currentMonth(today);
  const base = `/api/families/${familyId}`;
  const items = (of: string) => `${base}/items?${new URLSearchParams(monthRange(of))}`;
  const current = useResource<Movement[]>(items(month));
  const previous = useResource<Movement[]>(items(shiftMonth(month, -1)));
  const budgets = useResource<Budget[]>(`${base}/budgets?period=${month}`);
  const categories = useResource<Category[]>(`${base}/categories?includeDeprecated=true`);
  const all = [current, previous, budgets, categories];
  const failed = all.some((one) => one.failed);
  const retry = () => {
    for (const one of all) one.reload();
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: solo al registrar algo
  useEffect(() => {
    if (changes > 0) retry();
  }, [changes]);

  // sin el mes anterior o los presupuestos se muestra lo demás
  const ready =
    current.data &&
    categories.data &&
    (previous.data || previous.failed) &&
    (budgets.data || budgets.failed);
  const list =
    current.data && categories.data && ready
      ? highlights({
          current: current.data,
          previous: previous.data,
          budgets: budgets.data,
          categories: categories.data,
          currency,
          today,
        })
      : undefined;

  return (
    <section className={styles.form} aria-labelledby={id}>
      <h2 id={id}>{t.title}</h2>
      {!list && !failed && <p role="status">{t.loading}</p>}
      {failed && (
        <>
          <p role="status">{t.failed}</p>
          <button type="button" className={movementStyles.action} onClick={retry}>
            {texts.auth.retry}
          </button>
        </>
      )}
      {list?.length === 0 && <p>{t.none}</p>}
      {list && list.length > 0 && (
        <ul className={styles.list}>
          {list.map((one) => (
            <li key={"category" in one ? `${one.kind}-${one.category?.id}` : one.kind}>
              <Sentence one={one} currency={currency} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type Change = Extract<Highlight, { kind: "variation" }>["change"];

/** El texto dice si subió o bajó; el color solo lo acompaña. */
function Comparison({ change }: { change: Change | undefined }) {
  if (!change) return null;
  const direction = change.percent > 0 ? "up" : change.percent < 0 ? "down" : "same";
  return (
    <span className={styles[change.outcome]}>
      {texts.dashboard.change(direction, decimal.format(Math.abs(change.percent)))}
    </span>
  );
}

function Sentence({ one, currency }: { one: Highlight; currency: string }) {
  const money = (amount: number) => formatMoney(amount, currency);
  switch (one.kind) {
    case "exceeded":
      return <p className={styles.bad}>{t.exceeded(one.category.name, money(one.by))}</p>;
    case "near":
      return <p>{t.near(one.category.name, money(one.remaining))}</p>;
    case "projected":
      return (
        <p>{t.projected(one.category.name, one.day, money(one.projected), money(one.limit))}</p>
      );
    case "totals":
      return (
        <div className={styles.name}>
          <p>
            {t.expenses}: <strong>{money(one.expense)}</strong>{" "}
            <Comparison change={one.expenseChange} />
          </p>
          <p>
            {t.income}: <strong>{money(one.income)}</strong>{" "}
            <Comparison change={one.incomeChange} />
          </p>
        </div>
      );
    case "variation":
      return (
        <p className={styles.name}>
          {one.category.name}: <strong>{money(one.current)}</strong>
          <Comparison change={one.change} />
        </p>
      );
    case "largest": {
      const { movement, category } = one;
      return (
        <p className={styles.name}>
          <span>{t.largest}:</span>
          <Link to={`/movimientos/${movement.id}`}>{movement.title}</Link>
          <span>
            {[category?.name, day.format(new Date(movement.occurredOn))]
              .filter(Boolean)
              .join(" · ")}
            {" · "}
            <strong>{money(movement.amount.amount)}</strong>
          </span>
        </p>
      );
    }
  }
}
