import { useContext, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { texts } from "../../shared/i18n/es";
import { SubtitleContext } from "../../shared/ui/SubtitleContext";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { useSession } from "../auth/SessionContext";
import { CategoryIcon } from "../categories/CategoryIcon";
import { type Category, type CategoryType, colorOf, inDisplayOrder } from "../categories/rules";
import { MovementDetail } from "./MovementDetail";
import { formatMoney, formatSigned } from "./money";
import styles from "./movements.module.css";
import { NewMovement } from "./NewMovement";
import {
  byDay,
  currentMonth,
  dayLabel,
  type Movement,
  monthFromParam,
  monthLabel,
  monthRange,
  shiftMonth,
  totals,
} from "./rules";

const t = texts.movements;

export type Member = { userId: string; displayName: string | null; role?: "OWNER" | "MEMBER" };

const FILTERS = [
  { value: null, label: t.all, type: undefined, empty: t.empty },
  { value: "gastos", label: t.expenses, type: "EXPENSE", empty: t.noExpenses },
  { value: "ingresos", label: t.incomes, type: "INCOME", empty: t.noIncomes },
] as const;

export function MovementsPage() {
  const { active } = useFamilies();
  const subtitle = useContext(SubtitleContext);

  return (
    <>
      <h1>{texts.sections.movements}</h1>
      {subtitle && <p>{subtitle}</p>}
      {/* al cambiar de familia no se conservan sus datos */}
      {active && (
        <Movements
          key={active.familyId}
          familyId={active.familyId}
          currency={active.defaultCurrency ?? "CLP"}
        />
      )}
    </>
  );
}

function Movements({ familyId, currency }: { familyId: string; currency: string }) {
  // el mes y el tipo viven en la dirección: recargar o enlazar los conserva
  const [params, setParams] = useSearchParams();
  const month = monthFromParam(params.get("mes"));
  const filter = FILTERS.find(({ value }) => value === params.get("tipo")) ?? FILTERS[0];
  const categories = useResource<Category[]>(
    `/api/families/${familyId}/categories?includeDeprecated=true`,
  );
  const members = useResource<Member[]>(`/api/families/${familyId}/members`);
  const { itemId } = useParams();
  const navigate = useNavigate();
  const [notice, setNotice] = useState<string>();
  // la lista se vuelve a pedir tras cambiar algo desde el detalle
  const [changes, setChanges] = useState(0);
  const [removed, setRemoved] = useState<string[]>([]);
  const list = { pathname: "/movimientos", search: params.toString() };

  const leave = (id: string, message: string) => {
    setNotice(message);
    setRemoved((ids) => [...ids, id]);
    setChanges((count) => count + 1);
    void navigate(list, { replace: true });
  };

  const change = (name: string, value: string | null) =>
    setParams(
      (current) => {
        if (value) current.set(name, value);
        else current.delete(name);
        return current;
      },
      { replace: true },
    );
  const goTo = (next: string) => change("mes", next === currentMonth() ? null : next);
  const isCurrent = month === currentMonth();

  return (
    <div className={itemId ? `${styles.page} ${styles.withDetail}` : styles.page}>
      <div className={styles.master}>
        {notice && <p role="status">{notice}</p>}
        <div className={styles.months}>
          <button
            type="button"
            className={styles.action}
            aria-label={t.previous}
            onClick={() => goTo(shiftMonth(month, -1))}
          >
            ‹
          </button>
          <h2 aria-live="polite">{monthLabel(month)}</h2>
          <button
            type="button"
            className={styles.action}
            aria-label={t.next}
            disabled={isCurrent}
            onClick={() => goTo(shiftMonth(month, 1))}
          >
            ›
          </button>
          {!isCurrent && (
            <button type="button" className={styles.action} onClick={() => goTo(currentMonth())}>
              {t.current}
            </button>
          )}
        </div>
        <fieldset className={styles.filters}>
          <legend className={styles.hidden}>{t.filter}</legend>
          {FILTERS.map(({ value, label }) => (
            <button
              key={label}
              type="button"
              className={styles.action}
              aria-pressed={value === filter.value}
              onClick={() => change("tipo", value)}
            >
              {label}
            </button>
          ))}
        </fieldset>
        {/* otro mes empieza sin datos: nunca se muestran los del anterior */}
        <MonthList
          key={month}
          familyId={familyId}
          month={month}
          currency={currency}
          type={filter.type}
          empty={filter.empty}
          categories={categories}
          members={members}
          openId={itemId}
          search={params.toString()}
          changes={changes}
          removed={removed}
          onNotice={setNotice}
        />
      </div>
      {itemId && (
        <MovementDetail
          key={itemId}
          familyId={familyId}
          itemId={itemId}
          currency={currency}
          categories={categories}
          members={members}
          back={list}
          onChanged={() => setChanges((count) => count + 1)}
          onDeleted={(message) => leave(itemId, message)}
          onGone={() => leave(itemId, t.detail.gone)}
        />
      )}
    </div>
  );
}

type Resource<T> = { data?: T; failed: boolean; reload: () => void };

type ListProps = {
  familyId: string;
  month: string;
  currency: string;
  type?: CategoryType;
  empty: string;
  categories: Resource<Category[]>;
  members: Resource<Member[]>;
  openId?: string;
  search: string;
  changes: number;
  removed: string[];
  onNotice: (notice?: string) => void;
};

function MonthList(props: ListProps) {
  const { familyId, month, currency, type, empty, categories, members } = props;
  const { openId, search, changes, removed, onNotice } = props;
  const { state } = useSession();
  const userId = state.status === "signedIn" ? state.userId : undefined;
  const movements = useResource<Movement[]>(
    `/api/families/${familyId}/items?${new URLSearchParams(monthRange(month))}`,
  );

  const { reload } = movements;
  useEffect(() => {
    if (changes) reload();
  }, [changes, reload]);

  const saved = (date: string, transfer: boolean) => {
    const on = new Date(date);
    const where = currentMonth(on);
    onNotice(
      where === month
        ? transfer
          ? t.transfer.saved
          : texts.movements.form.saved
        : texts.movements.form.savedIn(monthLabel(where)),
    );
    movements.reload();
  };

  if (!movements.data || !categories.data || (!members.data && !members.failed)) {
    return movements.failed || categories.failed ? (
      <div role="alert">
        <p>{t.loadError}</p>
        <button
          type="button"
          className={styles.action}
          onClick={() => {
            movements.reload();
            categories.reload();
          }}
        >
          {texts.auth.retry}
        </button>
      </div>
    ) : (
      <p role="status">{t.loading}</p>
    );
  }

  const all = inDisplayOrder(categories.data);
  const current = movements.data.filter(({ id }) => !removed.includes(id));
  const total = totals(current);
  const days = byDay(current.filter((movement) => !type || movement.type === type));
  const balance = (amount: number) =>
    `${amount < 0 ? "-" : amount > 0 ? "+" : ""}${formatMoney(Math.abs(amount), currency)}`;

  // sin la lista de miembros solo se reconoce a quien mira
  const recordedBy = (id: string) => {
    if (id === userId) return t.you;
    if (!members.data) return undefined;
    const member = members.data.find((one) => one.userId === id);
    return member ? member.displayName?.trim() || t.noName : t.formerMember;
  };

  const row = (movement: Movement) => {
    const category = all.find(({ id }) => id === movement.categoryId);
    const tag = category?.tags.find(({ id }) => id === movement.tagId);
    const detail = [category?.name ?? t.noCategory, tag?.name].filter(Boolean).join(" · ");
    return (
      <li key={movement.id}>
        <Link
          to={{ pathname: `/movimientos/${movement.id}`, search }}
          className={styles.row}
          aria-current={movement.id === openId ? "page" : undefined}
          onClick={() => onNotice(undefined)}
        >
          <CategoryIcon
            icon={category?.icon}
            color={category ? colorOf(category, all) : "graphite"}
          />
          <span className={styles.text}>
            <strong>{movement.title}</strong>
            {movement.transfer && (
              <small>
                {movement.transfer.direction === "OUT"
                  ? t.transfer.to(movement.transfer.counterpartFamilyName)
                  : t.transfer.fromFamily(movement.transfer.counterpartFamilyName)}
              </small>
            )}
            <small>{detail}</small>
            <small>{recordedBy(movement.recordedBy)}</small>
          </span>
          <span className={movement.type === "INCOME" ? styles.income : styles.expense}>
            {formatSigned(movement.amount.amount, movement.amount.currency, movement.type)}
          </span>
        </Link>
      </li>
    );
  };

  return (
    <>
      <NewMovement
        familyId={familyId}
        currency={currency}
        onSaved={saved}
        onStale={movements.reload}
      />
      <fieldset className={styles.summary}>
        <legend className={styles.hidden}>{t.summary}</legend>
        <dl>
          <dt>{t.balance}</dt>
          <dd>{balance(total.balance)}</dd>
          <dt>{t.income}</dt>
          <dd className={styles.income}>{formatMoney(total.income, currency)}</dd>
          <dt>{t.expense}</dt>
          <dd className={styles.expense}>{formatMoney(total.expense, currency)}</dd>
        </dl>
      </fieldset>
      {days.length === 0 && <p>{empty}</p>}
      {days.map((day) => (
        <section key={day.day}>
          <div className={styles.day}>
            <h3>{dayLabel(day.date)}</h3>
            <span>{balance(day.subtotal)}</span>
          </div>
          <ul className={styles.list}>{day.items.map(row)}</ul>
        </section>
      ))}
    </>
  );
}
