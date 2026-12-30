import { useRef, useState } from "react";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { ApiError } from "../auth/api";
import { useSession } from "../auth/SessionContext";
import { passwordRules } from "../auth/validation";

const t = texts.profile;
const errors = texts.auth.errors;

const FIELDS = [
  { name: "current", label: t.currentPassword, autoComplete: "current-password" },
  { name: "next", label: t.newPassword, autoComplete: "new-password" },
  { name: "repeat", label: texts.auth.repeatPassword, autoComplete: "new-password" },
] as const;

type Name = (typeof FIELDS)[number]["name"];
const EMPTY: Record<Name, string> = { current: "", next: "", repeat: "" };

/** Rechazos del backend: los de un campo van junto a él. */
function rejection(failure: unknown): { field?: Name; text: string } {
  if (failure instanceof ApiError) {
    if (failure.code === "IDENTITY.INVALID_CREDENTIALS") {
      return { field: "current", text: t.wrongPassword };
    }
    if (failure.code === "IDENTITY.WEAK_PASSWORD") {
      return { field: "next", text: errors.passwordCommon };
    }
    if (failure.code === "HTTP.TOO_MANY_REQUESTS") return { text: errors.tooMany };
    if (failure.kind === "network") return { text: errors.offline };
  }
  return { text: errors.generic };
}

export function ChangePasswordDialog({
  onClose,
  onChanged,
}: {
  onClose: () => void;
  onChanged: () => void;
}) {
  const { session } = useSession();
  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<Name, boolean>>>({});
  const [rejected, setRejected] = useState<ReturnType<typeof rejection>>();
  const [busy, setBusy] = useState(false);
  const fieldsRef = useRef<HTMLDivElement>(null);

  async function save() {
    setTouched({ current: true, next: true, repeat: true });
    const invalid = FIELDS.findIndex(({ name }) => passwordRules[name](values));
    if (invalid >= 0) {
      fieldsRef.current?.querySelectorAll("input")[invalid]?.focus();
      return;
    }
    setBusy(true);
    setRejected(undefined);
    try {
      await session.request("/api/me/password", {
        method: "PATCH",
        body: { currentPassword: values.current, newPassword: values.next },
      });
      onChanged();
    } catch (failure) {
      setRejected(rejection(failure));
      setBusy(false);
    }
  }

  return (
    <FormDialog
      title={t.changePassword}
      dirty={Object.values(values).some(Boolean)}
      busy={busy}
      error={rejected?.field ? undefined : rejected?.text}
      onSubmit={save}
      onClose={onClose}
    >
      <div ref={fieldsRef}>
        {FIELDS.map(({ name, label, autoComplete }) => (
          <TextField
            key={name}
            label={label}
            type="password"
            autoComplete={autoComplete}
            maxLength={name === "current" ? undefined : 128}
            value={values[name]}
            error={
              (touched[name] ? passwordRules[name](values) : undefined) ??
              (rejected?.field === name ? rejected.text : undefined)
            }
            onChange={(event) => {
              setValues({ ...values, [name]: event.target.value });
              if (rejected?.field === name) setRejected(undefined);
            }}
            onBlur={() => setTouched((current) => ({ ...current, [name]: true }))}
          />
        ))}
      </div>
    </FormDialog>
  );
}
