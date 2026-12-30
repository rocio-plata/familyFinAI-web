import { useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { useSession } from "../auth/SessionContext";
import styles from "./paymentMethods.module.css";
import type { PaymentMethod } from "./types";

const t = texts.paymentMethods;
const MAX_NAME = 40;

type Props = {
  familyId: string;
  /** Sin medio es un alta. */
  method?: PaymentMethod;
  onClose: () => void;
  onSaved: (saved: PaymentMethod) => void;
  /** Otra persona lo eliminó. */
  onGone: () => void;
};

export function PaymentMethodFormDialog({ familyId, method, onClose, onSaved, onGone }: Props) {
  const { session } = useSession();
  const [name, setName] = useState(method?.name ?? "");
  const [nameError, setNameError] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function save() {
    const trimmed = name.trim();
    if (!trimmed) return setNameError(t.nameRequired);
    if (trimmed === method?.name) return onClose();

    setBusy(true);
    setError(undefined);
    const base = `/api/families/${familyId}/payment-methods`;
    const body = { name: trimmed };
    try {
      if (method) {
        await session.request(`${base}/${method.id}`, { method: "PATCH", body });
        onSaved({ ...method, name: trimmed });
      } else {
        onSaved((await session.request(base, { method: "POST", body })) as PaymentMethod);
      }
    } catch (failure) {
      setBusy(false);
      const code = errorCode(failure);
      if (code.endsWith(".DUPLICATE_PAYMENT_METHOD_NAME")) setNameError(t.duplicateName);
      else if (code.endsWith(".PAYMENT_METHOD_NOT_FOUND")) onGone();
      else setError(problemText(failure));
    }
  }

  return (
    <FormDialog
      title={method ? t.renameTitle : t.newTitle}
      dirty={name !== (method?.name ?? "")}
      busy={busy}
      error={error}
      onSubmit={save}
      onClose={onClose}
    >
      <TextField
        label={t.name}
        value={name}
        maxLength={MAX_NAME}
        autoComplete="off"
        error={nameError}
        onChange={(event) => {
          setName(event.target.value);
          setNameError(undefined);
        }}
      />
      <p className={styles.counter}>
        {name.length} / {MAX_NAME}
      </p>
    </FormDialog>
  );
}
