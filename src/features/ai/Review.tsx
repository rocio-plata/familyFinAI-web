import { useState } from "react";
import { errorCode } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { useSession } from "../auth/SessionContext";
import type { Kind } from "../movements/formFields";
import { type Draft, MovementFormDialog } from "../movements/MovementFormDialog";
import movementStyles from "../movements/movements.module.css";
import { TransferFormDialog } from "../movements/TransferFormDialog";
import styles from "./ai.module.css";
import { DiscardDialog, GONE } from "./DiscardDialog";
import { latestCounterpart } from "./latestCounterpart";
import { reviewValues, type Suggestion } from "./rules";

const t = texts.ai.review;

// por debajo se avisa, como en la app
const UNSURE = 0.7;

type Props = {
  familyId: string;
  currency: string;
  suggestion: Suggestion;
  /** La foto de la boleta, mientras siga cargada. */
  imageUrl?: string;
  onSaved: (transfer: boolean) => void;
  onClose: () => void;
  onDiscarded: () => void;
  onGone: () => void;
};

export function Review(props: Props) {
  const { familyId, currency, suggestion, imageUrl, onSaved, onClose, onDiscarded, onGone } = props;
  const { session } = useSession();
  const path = `/api/families/${familyId}/suggestions/${suggestion.id}`;
  const fallback = useResource<{ paymentMethodId: string | null }>(
    `/api/families/${familyId}/me/default-payment-method`,
  );
  const [initial] = useState(() => reviewValues(suggestion, currency));
  const [discarding, setDiscarding] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const { rawInput, merchantName, amount, confidence, transfer } = suggestion;
  const { families = [] } = useFamilies();
  const [kind, setKind] = useState<Kind>(transfer ? "TRANSFER" : suggestion.type);
  // lo escrito viaja de un formulario al otro al cambiar de tipo
  const [draft, setDraft] = useState<Draft | undefined>(() =>
    transfer ? { ...initial } : undefined,
  );
  const previous = (direction: "OUT" | "IN", otherId: string) =>
    latestCounterpart(session, familyId, direction, otherId);

  const header = (
    <div className={styles.header}>
      <strong className={styles.badge}>{t.badge}</strong>
      {rawInput && <p>{t.said(rawInput)}</p>}
      {merchantName && <p>{t.merchant(merchantName)}</p>}
      {confidence < UNSURE && <p>{t.unsure}</p>}
      {amount.currency !== currency && <p>{t.otherCurrency(amount.currency)}</p>}
      {kind === "TRANSFER" && transfer?.issue && <p>{t.issues[transfer.issue]}</p>}
    </div>
  );
  const footer = (
    <button
      type="button"
      className={movementStyles.action}
      onClick={(event) => {
        event.currentTarget.focus();
        setDiscarding(true);
      }}
    >
      {t.discard}
    </button>
  );
  const confirm = (body: Record<string, unknown>) =>
    session.request(`${path}/confirm`, { method: "POST", body });
  const failedAsGone = (failure: unknown) => {
    const gone = GONE.some((end) => errorCode(failure).endsWith(end));
    if (gone) onGone();
    return gone;
  };
  // una boleta nunca es una transferencia
  const canTransfer = suggestion.source !== "RECEIPT" && families.length > 1;

  return (
    <>
      {kind === "TRANSFER" ? (
        <TransferFormDialog
          familyId={familyId}
          currency={currency}
          draft={draft}
          onType={(type, next) => {
            setDraft({ ...next, type });
            setKind(type);
          }}
          onClose={onClose}
          onSaved={() => onSaved(true)}
          onStale={() => {}}
          review={{
            initial: {
              direction: transfer?.direction ?? (draft && draft.type === "INCOME" ? "IN" : "OUT"),
              otherId: transfer?.counterpartFamilyId ?? "",
              categoryId: initial.categoryId,
              tagId: initial.tagId,
            },
            header,
            footer,
            previous,
            confirm,
            failedAsGone,
          }}
        />
      ) : (
        <MovementFormDialog
          familyId={familyId}
          currency={currency}
          draft={draft}
          onTransfer={
            canTransfer
              ? (next) => {
                  setDraft(next);
                  setKind("TRANSFER");
                }
              : undefined
          }
          onClose={onClose}
          onSaved={() => onSaved(false)}
          onStale={() => {}}
          review={{
            initial,
            aside: imageUrl && (
              <div className={zoomed ? styles.zoomed : styles.photo}>
                <button
                  type="button"
                  aria-pressed={zoomed}
                  aria-label={texts.ai.receiptForm.zoom}
                  onClick={() => setZoomed(!zoomed)}
                >
                  <img src={imageUrl} alt={texts.ai.receiptForm.preview} />
                </button>
              </div>
            ),
            defaultMethodId: fallback.data?.paymentMethodId,
            header,
            footer,
            confirm,
            failedAsGone,
          }}
        />
      )}
      {discarding && (
        <DiscardDialog
          path={path}
          onClose={() => setDiscarding(false)}
          onDone={onDiscarded}
          onGone={onGone}
        />
      )}
    </>
  );
}
