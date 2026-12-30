import { useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { useSession } from "../auth/SessionContext";
import type { PaymentMethod } from "./types";

const t = texts.paymentMethods;

export type Action = "archive" | "delete";

type Props = {
  familyId: string;
  method: PaymentMethod;
  action: Action;
  onClose: () => void;
  onDone: (action: Action) => void;
  onGone: () => void;
};

/** Confirmación de archivar o eliminar. Si tiene movimientos, ofrece archivarlo. */
export function PaymentMethodActionDialog(props: Props) {
  const { familyId, method, onClose, onDone, onGone } = props;
  const { session } = useSession();
  const [action, setAction] = useState(props.action);
  // por qué el backend no lo permitió
  const [blocked, setBlocked] = useState<"inUse" | "default">();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function confirm() {
    const next = blocked === "inUse" ? "archive" : action;
    setBusy(true);
    setError(undefined);
    const path = `/api/families/${familyId}/payment-methods/${method.id}`;
    try {
      if (next === "archive") await session.request(`${path}/deprecate`, { method: "POST" });
      else await session.request(path, { method: "DELETE" });
      onDone(next);
    } catch (failure) {
      setBusy(false);
      const code = errorCode(failure);
      if (code.endsWith(".PAYMENT_METHOD_NOT_FOUND")) onGone();
      else if (code.endsWith(".PAYMENT_METHOD_IS_SOMEONES_DEFAULT")) setBlocked("default");
      else if (code.endsWith(".PAYMENT_METHOD_HAS_ASSOCIATED_ITEMS")) {
        setBlocked("inUse");
        setAction("archive");
      } else setError(problemText(failure));
    }
  }

  let title: string = action === "archive" ? t.archiveTitle : t.deleteTitle;
  let message: string = action === "archive" ? t.archiveMessage : t.deleteMessage;
  let submitLabel: string | null = action === "archive" ? t.archive : t.delete;
  if (blocked === "default") {
    title = t.defaultTitle;
    message = t.isDefault;
    submitLabel = null;
  } else if (blocked === "inUse") {
    title = t.inUseTitle;
    message = method.status === "ACTIVE" ? t.inUseOfferArchive : t.inUseArchived;
    if (method.status !== "ACTIVE") submitLabel = null;
  }

  return (
    <FormDialog
      title={title}
      dirty={false}
      busy={busy}
      error={error}
      submitLabel={submitLabel}
      cancelLabel={submitLabel ? undefined : t.understood}
      onSubmit={confirm}
      onClose={onClose}
    >
      <p>{message}</p>
    </FormDialog>
  );
}
