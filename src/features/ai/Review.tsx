import { useState } from "react";
import { errorCode } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { useResource } from "../account/useResource";
import { useSession } from "../auth/SessionContext";
import { MovementFormDialog } from "../movements/MovementFormDialog";
import movementStyles from "../movements/movements.module.css";
import styles from "./ai.module.css";
import { DiscardDialog, GONE } from "./DiscardDialog";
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
  onSaved: () => void;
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
  const { rawInput, merchantName, amount, confidence } = suggestion;

  return (
    <>
      <MovementFormDialog
        familyId={familyId}
        currency={currency}
        onClose={onClose}
        onSaved={onSaved}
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
          header: (
            <div className={styles.header}>
              <strong className={styles.badge}>{t.badge}</strong>
              {rawInput && <p>{t.said(rawInput)}</p>}
              {merchantName && <p>{t.merchant(merchantName)}</p>}
              {confidence < UNSURE && <p>{t.unsure}</p>}
              {amount.currency !== currency && <p>{t.otherCurrency(amount.currency)}</p>}
            </div>
          ),
          footer: (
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
          ),
          confirm: (body) => session.request(`${path}/confirm`, { method: "POST", body }),
          failedAsGone: (failure) => {
            const gone = GONE.some((end) => errorCode(failure).endsWith(end));
            if (gone) onGone();
            return gone;
          },
        }}
      />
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
