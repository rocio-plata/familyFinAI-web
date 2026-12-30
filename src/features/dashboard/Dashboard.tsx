import { type ReactNode, useEffect, useId, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { texts } from "../../shared/i18n/es";
import { Icon } from "../../shared/ui/Icon";
import { useResource } from "../account/useResource";
import { CategoryIcon } from "../categories/CategoryIcon";
import { CATEGORIES_PATH } from "../categories/paths";
import { type Category, type CategoryType, colorOf, inDisplayOrder } from "../categories/rules";
import { formatMoney } from "../movements/money";
import movementStyles from "../movements/movements.module.css";
import { NewMovement } from "../movements/NewMovement";
import {
  currentMonth,
  type Movement,
  monthFromParam,
  monthLabel,
  monthRange,
  shiftMonth,
} from "../movements/rules";
import type { PaymentMethod } from "../payment-methods/types";
import { DonutChart } from "./DonutChart";
import styles from "./dashboard.module.css";
import { categoryCards, comparison, methodCards, monthTotals, percentOf } from "./rules";

const t = texts.dashboard;

const decimal = new Intl.NumberFormat("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

type Resource<T> = { data?: T; failed: boolean; reload: () => void };

export function Dashboard({ familyId, currency }: { familyId: string; currency: string }) {
  const [params, setParams] = useSearchParams();
  const month = monthFromParam(params.get("mes"));
  const type: CategoryType = params.get("tipo") === "ingresos" ? "INCOME" : "EXPENSE";
  const isCurrent = month === currentMonth();
  const categories = useResource<Category[]>(
    `/api/families/${familyId}/categories?includeDeprecated=true`,
  );
  const [notice, setNotice] = useState<string>();
  const [changes, setChanges] = useState(0);
  const methods = useResource<PaymentMethod[]>(
    `/api/families/${familyId}/payment-methods?includeDeprecated=true`,
  );
  // la categoría desde la que se está registrando
  const [from, setFrom] = useState<{ type: CategoryType; categoryId: string }>();

  const change = (name: string, value: string | null) =>
    setParams(
      (current) => {
        if (value) current.set(name, value);
        else current.delete(name);
        return current;
      },
      { replace: true },
    );
  const goTo = (next: string) => {
    setNotice(undefined);
    change("mes", next === currentMonth() ? null : next);
  };

  const stale = () => setChanges((count) => count + 1);
  const saved = (occurredOn: string, transfer: boolean) => {
    const where = currentMonth(new Date(occurredOn));
    setNotice(
      where !== month
        ? texts.movements.form.savedIn(monthLabel(where))
        : transfer
          ? texts.movements.transfer.saved
          : texts.movements.form.saved,
    );
    stale();
  };

  return (
    <div className={styles.page}>
      <div className={movementStyles.months}>
        <button
          type="button"
          className={movementStyles.action}
          aria-label={texts.movements.previous}
          onClick={() => goTo(shiftMonth(month, -1))}
        >
          ‹
        </button>
        <h2 aria-live="polite">{monthLabel(month)}</h2>
        <button
          type="button"
          className={movementStyles.action}
          aria-label={texts.movements.next}
          disabled={isCurrent}
          onClick={() => goTo(shiftMonth(month, 1))}
        >
          ›
        </button>
        {!isCurrent && (
          <button
            type="button"
            className={movementStyles.action}
            onClick={() => goTo(currentMonth())}
          >
            {texts.movements.current}
          </button>
        )}
      </div>
      <NewMovement familyId={familyId} currency={currency} onSaved={saved} onStale={stale} />
      {from && (
        <NewMovement
          familyId={familyId}
          currency={currency}
          initial={from}
          onClose={() => setFrom(undefined)}
          onSaved={saved}
          onStale={stale}
        />
      )}
      {notice && <p role="status">{notice}</p>}
      {/* otro mes empieza sin datos: nunca se muestran los del anterior */}
      <Month
        key={month}
        familyId={familyId}
        month={month}
        currency={currency}
        type={type}
        categories={categories}
        methods={methods}
        changes={changes}
        onCategory={(categoryId) => setFrom({ type, categoryId })}
        onType={(next) => change("tipo", next === "INCOME" ? "ingresos" : null)}
      />
    </div>
  );
}

type MonthProps = {
  familyId: string;
  month: string;
  currency: string;
  type: CategoryType;
  categories: Resource<Category[]>;
  methods: Resource<PaymentMethod[]>;
  changes: number;
  onCategory: (categoryId: string) => void;
  onType: (type: CategoryType) => void;
};

function Month(props: MonthProps) {
  const { familyId, month, currency, type, categories, methods, changes, onType } = props;
  const path = (of: string) =>
    `/api/families/${familyId}/items?${new URLSearchParams(monthRange(of))}`;
  const movements = useResource<Movement[]>(path(month));
  const previous = useResource<Movement[]>(path(shiftMonth(month, -1)));
  const reload = () => {
    movements.reload();
    previous.reload();
    categories.reload();
    methods.reload();
  };

  const { reload: reloadMonth } = movements;
  const { reload: reloadPrevious } = previous;
  useEffect(() => {
    if (!changes) return;
    reloadMonth();
    reloadPrevious();
  }, [changes, reloadMonth, reloadPrevious]);

  if (!movements.data || !categories.data) {
    return movements.failed || categories.failed ? (
      <div role="alert">
        <p>{texts.movements.loadError}</p>
        <button type="button" className={movementStyles.action} onClick={reload}>
          {texts.auth.retry}
        </button>
      </div>
    ) : (
      <p role="status">{t.loading}</p>
    );
  }

  const totals = monthTotals(movements.data, currency);
  if (!totals) return <p role="alert">{t.mixed}</p>;

  const money = (amount: number) =>
    `${amount < 0 ? "-" : ""}${formatMoney(Math.abs(amount), currency)}`;
  const total = type === "INCOME" ? totals.income : totals.expense;
  const percent = percentOf(totals, type);
  const versus = comparison({
    current: movements.data,
    previous: previous.data,
    type,
    month,
    currency,
    today: new Date(),
  });

  const ordered = inDisplayOrder(categories.data);
  const cards = categoryCards(movements.data, categories.data, type);
  const spent = cards.filter(({ amount }) => amount > 0);
  const segments = spent.map(({ category, amount }) => ({
    key: category.id,
    color: colorOf(category, ordered),
    share: amount / total,
  }));
  const label = [
    `${t.chart}: ${money(total)}`,
    ...spent.map(({ category, amount }) => `${category.name} ${money(amount)}`),
  ].join(". ");

  const choice = (value: CategoryType, name: string, amount: number) => (
    <button
      type="button"
      className={styles.total}
      aria-pressed={type === value}
      onClick={() => onType(value)}
    >
      <span>{name}</span>
      <strong>{money(amount)}</strong>
    </button>
  );

  const payments = methods.data && methodCards(movements.data, methods.data, type);

  return (
    <div className={styles.month}>
      <section className={styles.summary}>
        {movements.failed && <p role="status">{t.stale}</p>}
        {movements.data.length === 0 && <p>{t.empty}</p>}
        <fieldset className={styles.totals}>
          <legend className={movementStyles.hidden}>{t.totals}</legend>
          {choice("EXPENSE", t.expenses, totals.expense)}
          {choice("INCOME", t.income, totals.income)}
          <p className={styles.available}>
            <span>{t.available}</span>
            <strong>{money(totals.balance)}</strong>
          </p>
        </fieldset>
        <div className={styles.chart}>
          <DonutChart segments={segments} label={label} />
          <div className={styles.center}>
            <strong>{money(total)}</strong>
          </div>
        </div>
        {percent !== undefined && (
          <p>{t.ofIncome(type === "INCOME" ? "100" : decimal.format(percent))}</p>
        )}
        {versus && (
          <p className={styles[versus.outcome]}>
            {t.change(
              versus.percent > 0 ? "up" : versus.percent < 0 ? "down" : "same",
              decimal.format(Math.abs(versus.percent)),
            )}
          </p>
        )}
      </section>
      <div className={styles.details}>
        <CardSection
          title={`${t.byCategory[type]} (${cards.length})`}
          manage={{ to: CATEGORIES_PATH, label: t.manageCategories }}
        >
          {cards.length === 0 && <p>{t.noCategories}</p>}
          <ul className={styles.cards}>
            {cards.map(({ category, amount }) => {
              const content = (
                <>
                  <CategoryIcon icon={category.icon} color={colorOf(category, ordered)} />
                  <span>{category.name}</span>
                  <strong>{money(amount)}</strong>
                  {category.status !== "ACTIVE" && <small>{t.archived}</small>}
                </>
              );
              const className = amount ? styles.card : `${styles.card} ${styles.unused}`;
              return (
                <li key={category.id}>
                  {category.status === "ACTIVE" ? (
                    <button
                      type="button"
                      className={className}
                      title={t.register(category.name)}
                      onClick={(event) => {
                        // el diálogo devuelve el foco a quien lo tenía
                        event.currentTarget.focus();
                        props.onCategory(category.id);
                      }}
                    >
                      {content}
                    </button>
                  ) : (
                    <div className={className}>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </CardSection>
        <CardSection
          title={texts.sections.paymentMethods}
          manage={{ to: "/medios-de-pago", label: t.manageMethods }}
        >
          {!payments && methods.failed && (
            <button type="button" className={movementStyles.action} onClick={methods.reload}>
              {texts.auth.retry}
            </button>
          )}
          <ul className={styles.cards}>
            {payments?.map(({ method, amount }) => (
              <li
                key={method?.id ?? "none"}
                className={amount ? styles.card : `${styles.card} ${styles.unused}`}
              >
                <Icon name="paymentMethods" />
                <span>{method?.name ?? t.noMethod}</span>
                <strong>{money(amount)}</strong>
                {method && method.status !== "ACTIVE" && <small>{t.archived}</small>}
              </li>
            ))}
          </ul>
        </CardSection>
      </div>
    </div>
  );
}

type SectionProps = {
  title: string;
  manage: { to: string; label: string };
  children: ReactNode;
};

function CardSection({ title, manage, children }: SectionProps) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <div className={styles.sectionTitle}>
        <h2 id={id}>{title}</h2>
        <Link to={manage.to} aria-label={manage.label}>
          {t.manage}
        </Link>
      </div>
      {children}
    </section>
  );
}
