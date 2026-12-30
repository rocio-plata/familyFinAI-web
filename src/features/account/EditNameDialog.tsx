import { useState } from "react";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { ApiError } from "../auth/api";
import { useSession } from "../auth/SessionContext";
import { displayNameError } from "../auth/validation";
import { useAccount } from "./AccountContext";

const errors = texts.auth.errors;

export function EditNameDialog({ current, onClose }: { current: string; onClose: () => void }) {
  const { session } = useSession();
  const { setDisplayName } = useAccount();
  const [name, setName] = useState(current);
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function save() {
    const invalid = displayNameError(name);
    setFieldError(invalid);
    if (invalid) return;
    const displayName = name.trim();
    if (displayName === current) return onClose();
    setBusy(true);
    setError(undefined);
    try {
      await session.request("/api/me/display-name", { method: "PATCH", body: { displayName } });
      setDisplayName(displayName);
      onClose();
    } catch (failure) {
      const offline = failure instanceof ApiError && failure.kind === "network";
      setError(offline ? errors.offline : errors.generic);
      setBusy(false);
    }
  }

  return (
    <FormDialog
      title={texts.profile.editName}
      dirty={name !== current}
      busy={busy}
      error={error}
      onSubmit={save}
      onClose={onClose}
    >
      <TextField
        label={texts.auth.displayName}
        value={name}
        maxLength={60}
        autoComplete="nickname"
        error={fieldError}
        onChange={(event) => {
          setName(event.target.value);
          setFieldError(undefined);
        }}
        onBlur={() => setFieldError(displayNameError(name))}
      />
    </FormDialog>
  );
}
