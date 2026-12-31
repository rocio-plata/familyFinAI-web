import { type ReactNode, useContext, useEffect, useId, useRef } from "react";
import { Link, useSearchParams } from "react-router";
import { texts } from "../../shared/i18n/es";
import { SubtitleContext } from "../../shared/ui/SubtitleContext";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import type { Category, CategoryType } from "../categories/rules";
import { formatMoney } from "../movements/money";
import movementStyles from "../movements/movements.module.css";
import {
  currentMonth,
  type Movement,
  monthFromParam,
  monthLabel,
  monthRange,
  shiftMonth,
} from "../movements/rules";
import type { PaymentMethod } from "../payment-methods/types";
import { Amount } from "./Amount";
import { Chart } from "./Chart";
import { signedMoney, Variation } from "./Comparison";
import { FilterPanel, PARAMS } from "./Filters";
import styles from "./reports.module.css";
import {
  existing,
  type Filters,
  filterOptions,
  type Group,
  type Grouping,
  keyOf,
  matching,
  type Query,
  report,
  trend,
  UNAVAILABLE,
} from "./rules";

const t = texts.reports;

const percent = new Intl.NumberFormat("es", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

// lo que se escribe en la dirección para cada agrupación
const GROUPINGS: { value: Grouping; param?: string }[] = [
  { value: "category" },
  { value: "tag", param: "etiqueta" },
  { value: "method", param: "medio" },
];

export function ReportsPage() {
  const { active } = useFamilies();
  const subtitle = useContext(SubtitleContext);
  const [, setParams] = useSearchParams();
  const familyId = active?.familyId;
  const shown = useRef(familyId);

  // otra familia empieza con los valores iniciales
  useEffect(() => {
    if (shown.current && familyId && shown.current !== familyId) setParams({}, { replace: true });
    shown.current = familyId;
  }, [familyId, setParams]);

  return (
    <>
      <h1>{texts.sections.reports}</h1>
      {subtitle && <p>{subtitle}</p>}
      {active && (
        <Reports
          key={active.familyId}
          familyId={active.familyId}
          currency={active.defaultCurrency ?? "CLP"}
        />
      )}
    </>
  );
}

function Reports({ familyId, currency }: { familyId: string; currency: string }) {
  const [params, setParams] = useSearchParams();
  const month = monthFromParam(params.get("mes"));
  const type: CategoryType = params.get("tipo") === "ingresos" ? "INCOME" : "EXPENSE";
  const grouping =
    GROUPINGS.find(({ param }) => param === (params.get("agrupar") ?? undefined))?.value ??
    "category";
  const isCurrent = month === currentMonth();
  // «total» o la clave de un grupo: se están viendo sus movimientos
  const seeing = params.get("ver") ?? undefined;
  const count = params.get("meses") === "12" ? 12 : 6;
  // otro mes no futuro; si no vale, el anterior
  const asked = params.get("comparar");
  const compared =
    asked && asked !== month && monthFromParam(asked) === asked ? asked : shiftMonth(month, -1);
  const compareTo = (next: string) =>
    change("comparar", next === shiftMonth(month, -1) ? undefined : next);
  // salta el propio mes elegido
  const step = (by: number) => {
    const next = shiftMonth(compared, by);
    return next === month ? shiftMonth(next, by) : next;
  };
  const later = step(1);
  const categories = useResource<Category[]>(
    `/api/families/${familyId}/categories?includeDeprecated=true`,
  );
  const methods = useResource<PaymentMethod[]>(
    `/api/families/${familyId}/payment-methods?includeDeprecated=true`,
  );

  const change = (name: string, value?: string) =>
    setParams(
      (current) => {
        if (value) current.set(name, value);
        else current.delete(name);
        return current;
      },
      { replace: true },
    );
  const filters: Filters = {
    categories: params.getAll(PARAMS.categories),
    tags: params.getAll(PARAMS.tags),
    methods: params.getAll(PARAMS.methods),
  };
  const filter = (next: Filters) =>
    setParams(
      (current) => {
        for (const [kind, name] of Object.entries(PARAMS)) {
          current.delete(name);
          for (const id of next[kind as keyof Filters]) current.append(name, id);
        }
        return current;
      },
      // al momento: si no, la casilla vuelve a su estado anterior hasta que cambia la dirección
      { replace: true, flushSync: true },
    );
  // las categorías y etiquetas son de un tipo; el medio de pago vale para los dos
  const choose = (next: CategoryType) =>
    setParams(
      (current) => {
        if (next === type) return current;
        current.delete(PARAMS.categories);
        current.delete(PARAMS.tags);
        if (next === "INCOME") current.set("tipo", "ingresos");
        else current.delete("tipo");
        return current;
      },
      { replace: true },
    );
  const goTo = (next: string) => change("mes", next === currentMonth() ? undefined : next);

  const choice = (label: string, pressed: boolean, choose: () => void) => (
    <button
      key={label}
      type="button"
      className={movementStyles.action}
      aria-pressed={pressed}
      onClick={choose}
    >
      {label}
    </button>
  );

  return (
    <div className={seeing ? undefined : styles.page}>
      {!seeing && (
        <>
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
          <fieldset className={styles.choices}>
            <legend>{t.type}</legend>
            {choice(t.types.EXPENSE, type === "EXPENSE", () => choose("EXPENSE"))}
            {choice(t.types.INCOME, type === "INCOME", () => choose("INCOME"))}
          </fieldset>
          <fieldset className={styles.choices}>
            <legend>{t.grouping}</legend>
            {GROUPINGS.map(({ value, param }) =>
              choice(t.groupings[value], grouping === value, () => change("agrupar", param)),
            )}
          </fieldset>
        </>
      )}
      {/* otro mes empieza sin datos: nunca se muestran los del anterior */}
      <Month
        key={month}
        familyId={familyId}
        month={month}
        currency={currency}
        query={{ type, grouping, filters }}
        onFilter={filter}
        seeing={seeing}
        compared={compared}
        compareControl={
          <div className={movementStyles.months}>
            <span>{t.compareWith}</span>
            <button
              type="button"
              className={movementStyles.action}
              aria-label={t.compareEarlier}
              onClick={() => compareTo(step(-1))}
            >
              ‹
            </button>
            <strong aria-live="polite">{monthLabel(compared)}</strong>
            <button
              type="button"
              className={movementStyles.action}
              aria-label={t.compareLater}
              disabled={later > currentMonth()}
              onClick={() => compareTo(later)}
            >
              ›
            </button>
          </div>
        }
        months={count}
        onMonths={(next) => change("meses", next === 12 ? "12" : undefined)}
        categories={categories}
        methods={methods}
      />
    </div>
  );
}

type Resource<T> = { data?: T; failed: boolean; reload: () => void };

type MonthProps = {
  familyId: string;
  month: string;
  currency: string;
  query: Query;
  categories: Resource<Category[]>;
  methods: Resource<PaymentMethod[]>;
  onFilter: (next: Filters) => void;
  seeing?: string;
  compared: string;
  compareControl: ReactNode;
  months: number;
  onMonths: (months: number) => void;
};

function Month(props: MonthProps) {
  const { familyId, month, currency, query, categories, methods, onFilter, seeing } = props;
  const { compared, compareControl, months, onMonths } = props;
  const [params] = useSearchParams();
  const movements = useResource<Movement[]>(
    `/api/families/${familyId}/items?${new URLSearchParams(monthRange(month))}`,
  );
  const other = useResource<Movement[]>(
    `/api/families/${familyId}/items?${new URLSearchParams(monthRange(compared))}`,
  );
  const shownMonths = Array.from({ length: months }, (_, i) => shiftMonth(month, i + 1 - months));
  const range = useResource<Movement[]>(
    `/api/families/${familyId}/items?${new URLSearchParams({
      from: monthRange(shownMonths[0] as string).from,
      to: monthRange(month).to,
    })}`,
  );
  const totalId = useId();
  const resources = [movements, categories, methods];
  const reload = () => {
    for (const resource of resources) resource.reload();
  };
  const failed = resources.some((resource) => resource.failed);

  if (!movements.data || !categories.data || !methods.data) {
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

  const catalog = { categories: categories.data, methods: methods.data };
  const filters = existing(query.filters, catalog);
  const today = new Date();
  const view = report(
    movements.data,
    catalog,
    { ...query, filters },
    currency,
    other.data && { month, comparedMonth: compared, compared: other.data, today },
  );
  if (!view) return <p role="alert">{t.mixed}</p>;

  const money = (amount: number) => formatMoney(amount, currency);
  const unnamed = query.grouping === "tag" ? t.noTag : t.noMethod;
  const nameOf = (group: Group) =>
    group.name ?? (group.key === UNAVAILABLE ? t.unavailable : unnamed);

  const see = (key: string) => {
    const next = new URLSearchParams(params);
    next.set("ver", key);
    return { search: next.toString() };
  };
  const amountLink = (key: string, name: string, amount: number) => (
    <Link to={see(key)} className={styles.see} aria-label={t.see(name, money(amount))}>
      {money(amount)}
    </Link>
  );

  if (seeing) {
    const selected = matching(movements.data, { ...query, filters });
    const shown =
      seeing === "total"
        ? selected
        : selected.filter((one) => keyOf(one, query.grouping, catalog) === seeing);
    const group = view.groups.find(({ key }) => key === seeing);
    return (
      <Amount
        familyId={familyId}
        currency={currency}
        title={group ? nameOf(group) : seeing === "total" ? t.total : monthLabel(month)}
        movements={shown}
        categories={catalog.categories}
        onChanged={() => {
          movements.reload();
          other.reload();
          range.reload();
        }}
      />
    );
  }

  return (
    <>
      {failed && <p role="status">{t.stale}</p>}
      <FilterPanel
        filters={filters}
        // lo archivado se ofrece si tiene montos en algo de lo que se muestra
        options={filterOptions(query.type, filters, catalog, [
          ...movements.data,
          ...(other.data ?? []),
          ...(range.data ?? []),
        ])}
        onChange={onFilter}
      />
      <p className={styles.total}>
        <span id={totalId}>{t.total}</span>
        <output aria-labelledby={totalId}>
          {view.total ? amountLink("total", t.total, view.total) : money(view.total)}
        </output>
      </p>
      {compareControl}
      {view.comparison ? (
        <p>
          {t.compared(monthLabel(compared))}: {money(view.comparison.compared)} ·{" "}
          {signedMoney(view.comparison.difference, currency)} · <Variation of={view.comparison} />
          {view.comparison.lastDay && <small> · {t.upTo(view.comparison.lastDay)}</small>}
        </p>
      ) : view.otherCurrency ? (
        <p>{t.compareCurrency}</p>
      ) : other.failed ? (
        <div role="alert">
          <p>{t.compareError}</p>
          <button type="button" className={movementStyles.action} onClick={other.reload}>
            {texts.auth.retry}
          </button>
        </div>
      ) : (
        <p role="status">{t.loading}</p>
      )}
      {view.empty && <p>{view.filteredOut ? t.filteredOut : t.none[query.type]}</p>}
      {view.groups.length > 0 && (
        <table className={styles.table}>
          <caption className={movementStyles.hidden}>{t.table}</caption>
          <thead>
            <tr>
              <th scope="col">{t.groupings[query.grouping]}</th>
              <th scope="col">{t.amount}</th>
              <th scope="col">{t.share}</th>
              {view.comparison && (
                <>
                  <th scope="col">{t.compared(monthLabel(compared))}</th>
                  <th scope="col">{t.difference}</th>
                  <th scope="col">{t.variation}</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {view.groups.map((group) => (
              <tr key={group.key}>
                <th scope="row">
                  {nameOf(group)}
                  {group.categoryName && <small> · {group.categoryName}</small>}
                  {group.archived && <small> · {t.archived}</small>}
                </th>
                {/* en pantallas estrechas cada celda muestra su columna */}
                <td data-label={t.amount}>
                  {group.amount
                    ? amountLink(group.key, nameOf(group), group.amount)
                    : money(group.amount)}
                </td>
                <td data-label={t.share}>{percent.format(group.share)} %</td>
                {group.comparison && (
                  <>
                    <td data-label={t.compared(monthLabel(compared))}>
                      {money(group.comparison.compared)}
                    </td>
                    <td data-label={t.difference}>
                      {signedMoney(group.comparison.difference, currency)}
                    </td>
                    <td data-label={t.variation}>
                      <Variation of={group.comparison} />
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <Chart
        points={
          range.data && trend(shownMonths, range.data, { ...query, filters }, currency, today)
        }
        currency={currency}
        months={months}
        failed={range.failed}
        onMonths={onMonths}
        onRetry={range.reload}
      />
    </>
  );
}
