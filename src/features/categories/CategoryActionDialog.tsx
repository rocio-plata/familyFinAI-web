import { useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { useSession } from "../auth/SessionContext";
import { isRejection, type Rejection } from "./errors";
import type { Category } from "./rules";

const t = texts.categories;

type Props = {
  familyId: string;
  category: Category;
  action: "archive" | "delete";
  onClose: () => void;
  onDone: (action: "archive" | "delete") => void;
  onRejected: (reason: Rejection) => void;
};

/** Confirmación de archivar o eliminar. Si tiene movimientos, ofrece archivarla. */
export function CategoryActionDialog(props: Props) {
  const { familyId, category, onClose, onDone, onRejected } = props;
  const { session } = useSession();
  const [action, setAction] = useState(props.action);
  const [inUse, setInUse] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const active = category.status === "ACTIVE";

  async function confirm() {
    const next = inUse ? "archive" : action;
    setBusy(true);
    setError(undefined);
    const path = `/api/families/${familyId}/categories/${category.id}`;
    try {
      if (next === "archive") await session.request(`${path}/deprecate`, { method: "POST" });
      else await session.request(path, { method: "DELETE" });
      onDone(next);
    } catch (failure) {
      setBusy(false);
      const rejection = isRejection(failure);
      if (rejection) onRejected(rejection);
      else if (errorCode(failure).endsWith(".CATEGORY_HAS_ASSOCIATED_ITEMS")) {
        setInUse(true);
        setAction("archive");
      } else setError(problemText(failure));
    }
  }

  let title: string = action === "archive" ? t.archiveTitle : t.deleteTitle;
  let message: string = action === "archive" ? t.archiveMessage : t.deleteMessage;
  let submitLabel: string | null = action === "archive" ? t.archive : t.delete;
  if (inUse) {
    title = t.inUseTitle;
    message = active ? t.inUseOfferArchive : t.inUseArchived;
    if (!active) submitLabel = null;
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
