import { useState } from "react";
import { problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { closedText } from "./closed";

const t = texts.invitations;

type Props = {
  familyName: string;
  respond: () => Promise<unknown>;
  onClose: () => void;
  /** Con un texto si ya no se podía responder. */
  onDone: (closed?: string) => void;
};

export function DeclineDialog({ familyName, respond, onClose, onDone }: Props) {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    setError(undefined);
    try {
      await respond();
      onDone();
    } catch (failure) {
      const closed = closedText(failure);
      if (closed) return onDone(closed);
      setBusy(false);
      setError(problemText(failure));
    }
  }

  return (
    <FormDialog
      title={t.declineOf(familyName)}
      dirty={false}
      busy={busy}
      error={error}
      submitLabel={t.decline}
      onSubmit={confirm}
      onClose={onClose}
    >
      <p>{t.declineMessage(familyName)}</p>
    </FormDialog>
  );
}
