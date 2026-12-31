import { useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { useSession } from "../auth/SessionContext";

const t = texts.ai;

// ya venció, se resolvió en otro sitio o no existe
export const GONE = [".SUGGESTION_EXPIRED", ".SUGGESTION_NOT_PENDING", ".SUGGESTION_NOT_FOUND"];

type Props = {
  path: string;
  onClose: () => void;
  onDone: () => void;
  onGone: () => void;
};

export function DiscardDialog({ path, onClose, onDone, onGone }: Props) {
  const { session } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function discard() {
    setBusy(true);
    setError(undefined);
    try {
      await session.request(path, { method: "DELETE" });
      onDone();
    } catch (failure) {
      setBusy(false);
      if (GONE.some((end) => errorCode(failure).endsWith(end))) onGone();
      else setError(problemText(failure));
    }
  }

  return (
    <FormDialog
      title={t.discardTitle}
      dirty={false}
      busy={busy}
      error={error}
      submitLabel={t.discard}
      onSubmit={discard}
      onClose={onClose}
    >
      <p>{t.discardMessage}</p>
    </FormDialog>
  );
}
