import { useEffect, useState } from "react";
import { Link, type To } from "react-router";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { useSession } from "../auth/SessionContext";
import type { Category } from "../categories/rules";
import type { PaymentMethod } from "../payment-methods/types";
import { MovementFormDialog } from "./MovementFormDialog";
import type { Member } from "./MovementsPage";
import { formatSigned } from "./money";
import styles from "./movements.module.css";
import { counterpartName, dayLabel, type Movement } from "./rules";
import { TransferFormDialog } from "./TransferFormDialog";

const t = texts.movements;
const d = t.detail;

type Props = {
  familyId: string;
  itemId: string;
  currency: string;
  categories: { data?: Category[] };
  members: { data?: Member[] };
  back: To;
  onChanged: () => void;
  onDeleted: (message: string) => void;
  onGone: () => void;
};

const isGone = (failure: unknown) => errorCode(failure).endsWith(".FINANCIAL_ITEM_NOT_FOUND");

export function MovementDetail(props: Props) {
  const { familyId, itemId, currency, categories, members, back } = props;
  const { onChanged, onDeleted, onGone } = props;
  const { session, state } = useSession();
  const { active } = useFamilies();
  const userId = state.status === "signedIn" ? state.userId : undefined;
  const path = `/api/families/${familyId}/items/${itemId}`;
  const item = useResource<Movement>(path);
  const methods = useResource<PaymentMethod[]>(
    `/api/families/${familyId}/payment-methods?includeDeprecated=true`,
  );
  const [open, setOpen] = useState<"edit" | "delete">();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const gone = isGone(item.error) && item.failed;

  useEffect(() => {
    if (gone) onGone();
  }, [gone, onGone]);

  const movement = item.data;
  const transfer = movement?.transfer;
  // unida: se cambia entera y en las dos familias, si se pertenece a ambas
  const linked = transfer?.linked;
  const show = (button: HTMLButtonElement, what: "edit" | "delete") => {
    button.focus();
    setError(undefined);
    setOpen(what);
  };

  async function remove() {
    setBusy(true);
    setError(undefined);
    try {
      await session.request(linked ? `/api/families/${familyId}/transfers/${transfer.id}` : path, {
        method: "DELETE",
      });
      onDeleted(linked ? t.transfer.deleted : d.deleted);
    } catch (failure) {
      setBusy(false);
      if (isGone(failure) || errorCode(failure).endsWith(".TRANSFER_NOT_FOUND")) onGone();
      else setError(problemText(failure));
    }
  }

  const content = () => {
    if (!movement) {
      return item.failed ? (
        <div role="alert">
          <p>{t.loadError}</p>
          <button type="button" className={styles.action} onClick={item.reload}>
            {texts.auth.retry}
          </button>
        </div>
      ) : (
        <p role="status">{d.loading}</p>
      );
    }

    const category = categories.data?.find(({ id }) => id === movement.categoryId);
    const tag = category?.tags.find(({ id }) => id === movement.tagId);
    const method = movement.paymentMethodId
      ? methods.data?.find(({ id }) => id === movement.paymentMethodId)?.name
      : d.noMethod;
    const member = members.data?.find((one) => one.userId === movement.recordedBy);
    const name =
      movement.recordedBy === userId
        ? t.you
        : members.data && (member ? member.displayName?.trim() || t.noName : t.formerMember);
    const who = [name, member?.role && texts.header.roles[member.role]].filter(Boolean).join(" · ");

    return (
      <>
        <h2>{movement.title}</h2>
        <p className={`${styles.amount} ${styles[movement.type.toLowerCase()]}`}>
          {formatSigned(movement.amount.amount, movement.amount.currency, movement.type)}
        </p>
        <dl>
          <dt>{d.type}</dt>
          <dd>{movement.type === "INCOME" ? t.form.incomeType : t.form.expenseType}</dd>
          <dt>{d.category}</dt>
          <dd>{[category?.name ?? t.noCategory, tag?.name].filter(Boolean).join(" · ")}</dd>
          <dt>{d.method}</dt>
          <dd>{method ?? "—"}</dd>
          <dt>{d.date}</dt>
          <dd>{dayLabel(movement.occurredOn)}</dd>
          {who && (
            <>
              <dt>{d.recordedBy}</dt>
              <dd>{who}</dd>
            </>
          )}
          {movement.note && (
            <>
              <dt>{d.note}</dt>
              <dd>{movement.note}</dd>
            </>
          )}
        </dl>
        {transfer && (
          <p>
            {transfer.direction === "OUT"
              ? t.transfer.to(counterpartName(transfer))
              : t.transfer.fromFamily(counterpartName(transfer))}
          </p>
        )}
        {transfer && !linked && (
          <p>
            {transfer.counterpartFamilyDeleted
              ? t.transfer.separatedByDeletion(active?.name ?? "")
              : t.transfer.separated(active?.name ?? "")}
          </p>
        )}
        {linked && transfer.canManage && (
          <p>{t.transfer.linked(active?.name ?? "", transfer.counterpartFamilyName)}</p>
        )}
        {linked && !transfer.canManage ? (
          <p>{t.transfer.notManageable}</p>
        ) : (
          <div className={styles.filters}>
            <button
              type="button"
              className={styles.action}
              onClick={(event) => show(event.currentTarget, "edit")}
            >
              {linked ? t.transfer.edit : d.edit}
            </button>
            <button
              type="button"
              className={styles.action}
              onClick={(event) => show(event.currentTarget, "delete")}
            >
              {linked ? t.transfer.delete : d.delete}
            </button>
          </div>
        )}
      </>
    );
  };

  return (
    <section className={styles.detail} aria-label={d.label}>
      <Link to={back} className={styles.back}>
        {d.back}
      </Link>
      {content()}
      {open === "edit" && linked && (
        <TransferFormDialog
          familyId={familyId}
          currency={currency}
          transferId={transfer.id}
          onClose={() => setOpen(undefined)}
          onSaved={() => {
            setOpen(undefined);
            item.reload();
            onChanged();
          }}
          onStale={onChanged}
          onGone={onGone}
        />
      )}
      {open === "edit" && movement && !linked && (
        <MovementFormDialog
          familyId={familyId}
          currency={currency}
          movement={movement}
          onClose={() => setOpen(undefined)}
          onSaved={() => {
            setOpen(undefined);
            item.reload();
            onChanged();
          }}
          onStale={() => {
            item.reload();
            onChanged();
          }}
          onGone={onGone}
        />
      )}
      {open === "delete" && (
        <FormDialog
          title={linked ? t.transfer.deleteTitle : d.deleteTitle}
          dirty={false}
          busy={busy}
          error={error}
          submitLabel={linked ? t.transfer.delete : d.delete}
          onSubmit={remove}
          onClose={() => setOpen(undefined)}
        >
          <p>
            {linked
              ? t.transfer.deleteMessage(active?.name ?? "", transfer.counterpartFamilyName)
              : d.deleteMessage}
          </p>
        </FormDialog>
      )}
    </section>
  );
}
