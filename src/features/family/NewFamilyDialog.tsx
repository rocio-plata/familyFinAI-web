import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { type Family, useFamilies } from "../account/FamiliesContext";
import { ApiError } from "../auth/api";
import { useSession } from "../auth/SessionContext";
import { FAMILY_PATH } from "./paths";
import { NAME_MAX, nameError } from "./rules";

const t = texts.family;

export function NewFamilyDialog({ onClose }: { onClose: () => void }) {
  const { session } = useSession();
  const { families = [], add } = useFamilies();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  // un alta sin respuesta puede haberse aplicado: se comprueba antes de repetirla
  const unanswered = useRef<string[]>(undefined);

  const done = async (family: Family) => {
    // primero se sale de la sección: la anterior reacciona al cambio de familia en su propia dirección
    await navigate(FAMILY_PATH, { flushSync: true });
    add(family);
    onClose();
  };

  async function save() {
    const trimmed = name.trim();
    const problem = nameError(
      trimmed,
      families.map((family) => family.name),
    );
    setFieldError(problem);
    if (problem) return;

    setBusy(true);
    setError(undefined);
    try {
      if (unanswered.current) {
        const before = unanswered.current;
        const now = (await session.request("/api/me/families")) as Family[];
        const made = now.find(
          ({ familyId, name }) => name === trimmed && !before.includes(familyId),
        );
        if (made) return await done(made);
      }
      const made = (await session.request("/api/families", {
        method: "POST",
        body: { name: trimmed },
      })) as { id: string; name: string; defaultCurrency: string };
      await done({
        familyId: made.id,
        name: made.name,
        defaultCurrency: made.defaultCurrency,
        role: "OWNER",
        memberCount: 1,
      });
    } catch (failure) {
      setBusy(false);
      if (!(failure instanceof ApiError) || failure.kind !== "api") {
        unanswered.current ??= families.map((family) => family.familyId);
      }
      if (errorCode(failure).endsWith(".INVALID_FAMILY_NAME")) setFieldError(t.nameRequired);
      else setError(problemText(failure));
    }
  }

  return (
    <FormDialog
      title={t.create}
      submitLabel={t.createSubmit}
      dirty={!!name}
      busy={busy}
      error={error}
      onSubmit={save}
      onClose={onClose}
    >
      <TextField
        label={t.name}
        value={name}
        maxLength={NAME_MAX}
        autoComplete="off"
        error={fieldError}
        onChange={(event) => {
          setName(event.target.value);
          setFieldError(undefined);
        }}
      />
      <p>{t.nameHint}</p>
    </FormDialog>
  );
}
