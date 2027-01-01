import { useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { type Family, useFamilies } from "../account/FamiliesContext";
import { useSession } from "../auth/SessionContext";
import type { Outdated } from "./MemberDialog";
import { NAME_MAX, nameError } from "./rules";

const t = texts.family;

type Props = {
  family: Family;
  onClose: () => void;
  onDone: (name: string) => void;
  onOutdated: (why: Outdated) => void;
};

export function RenameFamilyDialog({ family, onClose, onDone, onOutdated }: Props) {
  const { session } = useSession();
  const { families = [] } = useFamilies();
  // el del momento de abrir: otra persona puede cambiarlo mientras tanto
  const [initial] = useState(family.name);
  const [name, setName] = useState(initial);
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const trimmed = name.trim();
  const dirty = trimmed !== initial.trim();

  async function save() {
    if (!dirty) return onClose();
    const others = families.filter(({ familyId }) => familyId !== family.familyId);
    const problem = nameError(
      trimmed,
      others.map((other) => other.name),
    );
    setFieldError(problem);
    if (problem) return;

    setBusy(true);
    setError(undefined);
    try {
      await session.request(`/api/families/${family.familyId}`, {
        method: "PATCH",
        body: { name: trimmed },
      });
      onDone(trimmed);
    } catch (failure) {
      setBusy(false);
      const code = errorCode(failure);
      if (code.endsWith(".INSUFFICIENT_ROLE")) onOutdated("noPermission");
      else if (code.endsWith(".NOT_A_MEMBER")) onOutdated("notMember");
      else if (code.endsWith(".INVALID_FAMILY_NAME")) setFieldError(t.nameRequired);
      else setError(problemText(failure));
    }
  }

  return (
    <FormDialog
      title={t.rename}
      dirty={dirty}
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
    </FormDialog>
  );
}
