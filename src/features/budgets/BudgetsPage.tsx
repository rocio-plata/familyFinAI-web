import { useContext, useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { texts } from "../../shared/i18n/es";
import { SubtitleContext } from "../../shared/ui/SubtitleContext";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { CategoryIcon } from "../categories/CategoryIcon";
import { type Category, colorOf, inDisplayOrder } from "../categories/rules";
import { formatMoney } from "../movements/money";
import movementStyles from "../movements/movements.module.css";
import {
  currentMonth,
  type Movement,
  monthLabel,
  monthRange,
  shiftMonth,
} from "../movements/rules";
import styles from "./budgets.module.css";
import { type Budget, budgetMonth, budgetView, isEditable, lastMonth } from "./rules";

const t = texts.budgets;

export function BudgetsPage() {
  const { active } = useFamilies();
  const subtitle = useContext(SubtitleContext);
  const [, setParams] = useSearchParams();
  const familyId = active?.familyId;
  const shown = useRef(familyId);

  // otra familia empieza en su mes en curso
  useEffect(() => {
    if (shown.current && familyId && shown.current !== familyId) setParams({}, { replace: true });
    shown.current = familyId;
  }, [familyId, setParams]);

  return (
    <>
      <h1>{texts.sections.budgets}</h1>
      {subtitle && <p>{subtitle}</p>}
      {active && (
        <Budgets
          key={active.familyId}
          familyId={active.familyId}
          currency={active.defaultCurrency ?? "CLP"}
        />
      )}
    </>
  );
}

function Budgets({ familyId, currency }: { familyId: string; currency: string }) {
  const [params, setParams] = useSearchParams();
  const month = budgetMonth(params.get("mes"));
  const categories = useResource<Category[]>(
    `/api/families/${familyId}/categories?includeDeprecated=true`,
  );

  const goTo = (next: string) =>
    setParams(next === currentMonth() ? {} : { mes: next }, { replace: true });

  const arrow = (label: string, sign: string, by: number, disabled = false) => (
    <button
      type="button"
      className={movementStyles.action}
      aria-label={label}
      disabled={disabled}
      onClick={() => goTo(shiftMonth(month, by))}
    >
      {sign}
    </button>
  );

  return (
    <div className={styles.page}>
      <div className={movementStyles.months}>
        {arrow(texts.movements.previous, "‹", -1)}
        <h2 aria-live="polite">{monthLabel(month)}</h2>
        {arrow(texts.movements.next, "›", 1, month >= lastMonth())}
        {month !== currentMonth() && (
          <button
            type="button"
            className={movementStyles.action}
            onClick={() => goTo(currentMonth())}
          >
            {texts.movements.current}
          </button>
        )}
      </div>
      {/* otro mes empieza sin datos: nunca se muestran los del anterior */}
      <Month
        key={month}
        familyId={familyId}
        month={month}
        currency={currency}
        categories={categories}
      />
    </div>
  );
}

type MonthProps = {
  familyId: string;
  month: string;
  currency: string;
  categories: { data?: Category[]; failed: boolean; reload: () => void };
};

function Month({ familyId, month, currency, categories }: MonthProps) {
  const budgets = useResource<Budget[]>(`/api/families/${familyId}/budgets?period=${month}`);
  const movements = useResource<Movement[]>(
    `/api/families/${familyId}/items?${new URLSearchParams(monthRange(month))}`,
  );
  const resources = [budgets, movements, categories];
  const reload = () => {
    for (const resource of resources) resource.reload();
  };
  const failed = resources.some((resource) => resource.failed);

  if (!budgets.data || !movements.data || !categories.data) {
    return failed ? (
      <div role="alert">
        <p>{t.error}</p>
        <button type="button" className={movementStyles.action} onClick={reload}>
          {texts.auth.retry}
        </button>
      </div>
    ) : (
      <p role="status">{t.loading}</p>
    );
  }

  const view = budgetView(budgets.data, movements.data, categories.data, currency);
  if (!view) return <p role="alert">{t.mixed}</p>;

  const money = (amount: number) =>
    `${amount < 0 ? "-" : ""}${formatMoney(Math.abs(amount), currency)}`;
  const ordered = inDisplayOrder(categories.data);
  const icon = (category?: Category) => (
    <CategoryIcon icon={category?.icon} color={category ? colorOf(category, ordered) : "sage"} />
  );
  const figures = [
    [t.budgeted, view.summary.budgeted],
    [t.spent, view.summary.spent],
    [t.remaining, view.summary.remaining],
    [t.outside, view.summary.outside],
    [t.total, view.summary.total],
  ] as const;

  return (
    <>
      {failed && <p role="status">{t.stale}</p>}
      <section aria-label={t.summary}>
        <dl className={styles.summary}>
          {figures.map(([name, amount]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{money(amount)}</dd>
            </div>
          ))}
        </dl>
      </section>
      {view.rows.length === 0 && <p>{isEditable(month) ? t.none : t.nonePast}</p>}
      <ul className={styles.list} aria-label={t.list}>
        {view.rows.map(({ budget, category, spent, limit, remaining, state }) => {
          const name = category?.name ?? t.unknown;
          return (
            <li key={budget.id} className={styles.row}>
              {icon(category)}
              <strong className={styles.name}>
                {name}
                {category && category.status !== "ACTIVE" && <small> {t.archived}</small>}
              </strong>
              <span className={styles[state]}>{t.states[state]}</span>
              <progress
                className={`${styles.bar} ${styles[state]}`}
                aria-label={t.progress(name)}
                max={limit}
                value={Math.min(spent, limit)}
              />
              <span>{t.detail(money(spent), money(limit))}</span>
              <span>{t.left(money(remaining))}</span>
            </li>
          );
        })}
      </ul>
      {view.outside.length > 0 && (
        <>
          <h2 className={styles.title}>{t.outside}</h2>
          <ul className={styles.list} aria-label={t.outside}>
            {view.outside.map(({ category, amount }) => (
              <li key={category.id} className={styles.free}>
                {icon(category)}
                <span className={styles.name}>
                  {category.name}
                  {category.status !== "ACTIVE" && <small> {t.archived}</small>}
                </span>
                <strong>{money(amount)}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
