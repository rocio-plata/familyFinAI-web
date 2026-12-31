import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { texts } from "../../shared/i18n/es";
import { useResource } from "../account/useResource";
import { useSession } from "../auth/SessionContext";
import { type Category, inDisplayOrder } from "../categories/rules";
import { MovementDetail } from "../movements/MovementDetail";
import { MovementRow } from "../movements/MovementRow";
import type { Member } from "../movements/MovementsPage";
import { formatMoney } from "../movements/money";
import movementStyles from "../movements/movements.module.css";
import { byDay, dayLabel, type Movement, totals } from "../movements/rules";

const t = texts.reports;

type Props = {
  familyId: string;
  currency: string;
  /** El nombre del monto que se está viendo. */
  title: string;
  movements: Movement[];
  categories: Category[];
  onChanged: () => void;
};

/** Los movimientos que suman un monto, con su detalle al lado. */
export function Amount({ familyId, currency, title, movements, categories, onChanged }: Props) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useSession();
  const userId = state.status === "signedIn" ? state.userId : undefined;
  const members = useResource<Member[]>(`/api/families/${familyId}/members`);
  const [notice, setNotice] = useState<string>();
  const itemId = params.get("item");

  const search = (without: string[], extra?: [string, string]) => {
    const next = new URLSearchParams(params);
    for (const name of without) next.delete(name);
    if (extra) next.set(...extra);
    return { search: next.toString() };
  };
  const leave = (message: string) => {
    setNotice(message);
    onChanged();
    void navigate(search(["item"]), { replace: true });
  };

  const recordedBy = (id: string) => {
    if (id === userId) return texts.movements.you;
    if (!members.data) return undefined;
    const member = members.data.find((one) => one.userId === id);
    return member
      ? member.displayName?.trim() || texts.movements.noName
      : texts.movements.formerMember;
  };

  const ordered = inDisplayOrder(categories);
  const { balance } = totals(movements);
  const money = (amount: number) =>
    `${amount < 0 ? "-" : "+"}${formatMoney(Math.abs(amount), currency)}`;

  return (
    <div
      className={
        itemId ? `${movementStyles.page} ${movementStyles.withDetail}` : movementStyles.page
      }
    >
      <section className={movementStyles.master} aria-label={t.movements}>
        <p>
          <Link to={search(["ver", "item"])}>{t.back}</Link>
        </p>
        <h2>
          {title} · {money(balance)}
        </h2>
        {notice && <p role="status">{notice}</p>}
        {movements.length === 0 && <p>{t.noneLeft}</p>}
        {byDay(movements).map((day) => (
          <section key={day.day}>
            <div className={movementStyles.day}>
              <h3>{dayLabel(day.date)}</h3>
              <span>{money(day.subtotal)}</span>
            </div>
            <ul className={movementStyles.list}>
              {day.items.map((movement) => (
                <MovementRow
                  key={movement.id}
                  movement={movement}
                  categories={ordered}
                  recordedBy={recordedBy(movement.recordedBy)}
                  to={search([], ["item", movement.id])}
                  current={movement.id === itemId}
                  onClick={() => setNotice(undefined)}
                />
              ))}
            </ul>
          </section>
        ))}
      </section>
      {itemId && (
        <MovementDetail
          key={itemId}
          familyId={familyId}
          itemId={itemId}
          currency={currency}
          categories={{ data: categories }}
          members={members}
          back={search(["item"])}
          onChanged={onChanged}
          onDeleted={leave}
          onGone={() => leave(texts.movements.detail.gone)}
        />
      )}
    </div>
  );
}
