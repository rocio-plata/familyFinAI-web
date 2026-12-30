import { useRef, useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { useAccount } from "../account/AccountContext";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { useSession } from "../auth/SessionContext";
import styles from "./family.module.css";
import { type Invitation, inInvitationOrder, shortDate } from "./rules";

const t = texts.invitations;

type Received = Omit<Invitation, "invitedEmail"> & {
  familyId: string;
  familyName: string;
  invitedBy?: { displayName: string | null } | null;
};

/** Por qué una invitación ya no se puede responder, o nada si el fallo es pasajero. */
function closedText(failure: unknown) {
  const code = errorCode(failure);
  if (/\.(INVITATION_(NOT_FOUND|EXPIRED|NOT_PENDING)|FAMILY_NOT_FOUND)$/.test(code)) return t.gone;
  if (code.endsWith(".INVITATION_NOT_FOR_USER")) return t.notForYou;
  return code.endsWith(".ALREADY_MEMBER") ? t.memberAlready : undefined;
}

export function InvitationsPage() {
  const { session } = useSession();
  const { families, active, reload: reloadFamilies, select } = useFamilies();
  const { reloadUnread } = useAccount();
  const { data, failed, reload, update } = useResource<Received[]>("/api/me/invitations");
  const [accepted, setAccepted] = useState<Received>();
  const [declining, setDeclining] = useState<Received>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();
  const [error, setError] = useState<string>();
  const title = useRef<HTMLHeadingElement>(null);

  const clear = () => {
    setAccepted(undefined);
    setNotice(undefined);
    setError(undefined);
  };

  /** La invitación deja la lista; el foco pasa al título porque su botón desaparece. */
  const settled = (id: string) => {
    update((list) => list.filter((one) => one.id !== id));
    reload();
    reloadUnread();
    title.current?.focus();
  };

  const respond = (invitation: Received, answer: "accept" | "decline") =>
    session.request(`/api/invitations/${invitation.id}/${answer}`, { method: "POST" });

  async function accept(invitation: Received) {
    if (busy) return;
    setBusy(true);
    clear();
    try {
      await respond(invitation, "accept");
      setAccepted(invitation);
      reloadFamilies();
      settled(invitation.id);
    } catch (failure) {
      const closed = closedText(failure);
      setError(closed ?? problemText(failure));
      if (closed) {
        reloadFamilies();
        settled(invitation.id);
      }
    }
    setBusy(false);
  }

  // solo cuando ya está en la lista y no es la que se ve
  const canSwitch =
    accepted &&
    accepted.familyId !== active?.familyId &&
    families?.some(({ familyId }) => familyId === accepted.familyId);

  const list = () => {
    if (!data) {
      return failed ? (
        <div role="alert">
          <p>{t.error}</p>
          <button type="button" className={styles.action} onClick={reload}>
            {texts.auth.retry}
          </button>
        </div>
      ) : (
        <p role="status">{t.loading}</p>
      );
    }
    if (!data.length) return <p>{t.none}</p>;
    return (
      <ul className={styles.list} aria-label={t.title}>
        {inInvitationOrder(data).map((invitation) => {
          const name = invitation.familyName;
          return (
            <li key={invitation.id} className={styles.row}>
              <span className={styles.who}>
                <strong>{name}</strong>
                <small>
                  {t.from(
                    invitation.invitedBy?.displayName || t.someone,
                    texts.header.roles[invitation.role],
                  )}
                </small>
                <small>{t.until(shortDate(invitation.expiresAt))}</small>
              </span>
              <span className={styles.actions}>
                <button
                  type="button"
                  className={styles.action}
                  aria-label={t.acceptOf(name)}
                  aria-disabled={busy}
                  onClick={() => accept(invitation)}
                >
                  {t.accept}
                </button>
                <button
                  type="button"
                  className={styles.action}
                  aria-label={t.declineOf(name)}
                  aria-disabled={busy}
                  onClick={(event) => {
                    if (busy) return;
                    event.currentTarget.focus();
                    clear();
                    setDeclining(invitation);
                  }}
                >
                  {t.decline}
                </button>
              </span>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className={styles.page}>
      <h1 ref={title} tabIndex={-1}>
        {t.title}
      </h1>
      {accepted && (
        <div role="status" className={styles.notice}>
          <p>{t.accepted(accepted.familyName)}</p>
          {canSwitch && (
            <button
              type="button"
              className={styles.action}
              onClick={() => {
                select(accepted.familyId);
                clear();
                title.current?.focus();
              }}
            >
              {t.switchTo}
            </button>
          )}
        </div>
      )}
      {notice && (
        <p role="status" className={styles.notice}>
          {notice}
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {list()}
      <p>{t.others}</p>
      {declining && (
        <DeclineDialog
          invitation={declining}
          respond={() => respond(declining, "decline")}
          onClose={() => setDeclining(undefined)}
          onDone={(closed) => {
            setDeclining(undefined);
            if (closed) setError(closed);
            else setNotice(t.declined(declining.familyName));
            settled(declining.id);
          }}
        />
      )}
    </div>
  );
}

type DeclineProps = {
  invitation: Received;
  respond: () => Promise<unknown>;
  onClose: () => void;
  /** Con un texto si ya no se podía responder. */
  onDone: (closed?: string) => void;
};

function DeclineDialog({ invitation, respond, onClose, onDone }: DeclineProps) {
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
      title={t.declineOf(invitation.familyName)}
      dirty={false}
      busy={busy}
      error={error}
      submitLabel={t.decline}
      onSubmit={confirm}
      onClose={onClose}
    >
      <p>{t.declineMessage(invitation.familyName)}</p>
    </FormDialog>
  );
}
