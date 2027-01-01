import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { type Family, useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { ApiError } from "../auth/api";
import { useSession } from "../auth/SessionContext";
import styles from "./family.module.css";
import type { Outdated } from "./MemberDialog";

const t = texts.family;

type Impact = {
  items: number;
  budgets: number;
  categories: number;
  paymentMethods: number;
  members: number;
  transfers: number;
};

type Props = {
  family: Family;
  onClose: () => void;
  onOutdated: (why: Outdated) => void;
};

const lostAccess = (failure: unknown): Outdated | undefined => {
  const code = errorCode(failure);
  if (code.endsWith(".INSUFFICIENT_ROLE")) return "noPermission";
  return code.endsWith(".NOT_A_MEMBER") ? "notMember" : undefined;
};

/** Eliminar una familia en dos pasos: qué se pierde y, después, escribir su nombre. */
export function DeleteFamilyDialog({ family, onClose, onOutdated }: Props) {
  const { familyId, name } = family;
  const { session } = useSession();
  const { deleting, remove, reload: reloadFamilies } = useFamilies();
  const navigate = useNavigate();
  const impact = useResource<Impact>(`/api/families/${familyId}/deletion-impact`);
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  // una eliminación sin respuesta puede haberse aplicado
  const unanswered = useRef(false);
  const field = useRef<HTMLInputElement>(null);
  const hint = useId();

  const denied = lostAccess(impact.error);
  useEffect(() => {
    if (denied && !unanswered.current) onOutdated(denied);
  }, [denied, onOutdated]);

  useEffect(() => {
    if (confirming) field.current?.focus();
  }, [confirming]);

  async function finish() {
    // primero se sale de la sección, que es de la familia que desaparece
    await navigate("/", { flushSync: true });
    remove(family);
  }

  /** Sin respuesta: la lista de familias dice si se eliminó. */
  async function check() {
    try {
      const now = (await session.request("/api/me/families")) as Family[];
      if (!now.some((one) => one.familyId === familyId)) return await finish();
      setError(t.notDeleted);
    } catch {
      setError(t.deleteUnknown);
    }
    setBusy(false);
  }

  async function confirm() {
    setBusy(true);
    setError(undefined);
    deleting(family);
    try {
      await session.request(`/api/families/${familyId}/deletion`, {
        method: "POST",
        body: { confirmationName: typed.trim() },
      });
      await finish();
    } catch (failure) {
      if (!(failure instanceof ApiError) || failure.kind !== "api") {
        unanswered.current = true;
        return check();
      }
      const why = lostAccess(failure);
      const gone = why === "notMember" || errorCode(failure).endsWith(".FAMILY_NOT_FOUND");
      // el intento anterior sí la eliminó
      if (unanswered.current && gone) return finish();

      deleting(family, false);
      setBusy(false);
      if (why || gone) onOutdated(why ?? "notMember");
      else if (errorCode(failure).endsWith(".DELETION_NAME_MISMATCH")) {
        setConfirming(false);
        setTyped("");
        setError(t.deleteNameChanged);
        reloadFamilies();
      } else setError(problemText(failure));
    }
  }

  const { data } = impact;
  const matches = typed.trim() === name.trim();

  const risks = ({ members, transfers, ...lost }: Impact) => {
    const items = (["items", "budgets", "categories", "paymentMethods"] as const).filter(
      (key) => lost[key] > 0,
    );
    return (
      <>
        <p className={styles.warning}>{t.irreversible}</p>
        {items.length ? (
          <>
            <p>{t.lost}</p>
            <ul>
              {items.map((key) => (
                <li key={key}>{t.lostItems[key](lost[key])}</li>
              ))}
            </ul>
          </>
        ) : (
          <p>{t.lostNothing}</p>
        )}
        {members > 1 && <p>{t.lostAccess(members - 1)}</p>}
        {transfers > 0 && <p>{t.lostTransfers(transfers)}</p>}
      </>
    );
  };

  return (
    <FormDialog
      title={t.deleteTitle(name)}
      dirty={false}
      busy={busy}
      error={error}
      danger={confirming}
      busyLabel={t.deleting}
      submitLabel={!data ? null : confirming ? t.deleteConfirm : t.deleteContinue}
      submitDisabled={confirming && !matches}
      submitDescribedBy={confirming && !matches ? hint : undefined}
      onSubmit={() => {
        if (confirming) return void confirm();
        setError(undefined);
        setConfirming(true);
      }}
      onClose={onClose}
    >
      {!data &&
        (impact.failed ? (
          <div role="alert">
            <p>{t.deleteLoadError}</p>
            <button type="button" className={styles.action} onClick={impact.reload}>
              {texts.auth.retry}
            </button>
          </div>
        ) : (
          <p role="status">{t.deleteLoading}</p>
        ))}
      {data && !confirming && risks(data)}
      {data && confirming && (
        <>
          <TextField
            ref={field}
            label={t.deleteType(name)}
            value={typed}
            disabled={busy}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            onChange={(event) => setTyped(event.target.value)}
          />
          <p id={hint}>{t.deleteTypeHint}</p>
        </>
      )}
    </FormDialog>
  );
}
