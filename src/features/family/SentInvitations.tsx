import { useRef, useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { useResource } from "../account/useResource";
import { ApiError } from "../auth/api";
import { useSession } from "../auth/SessionContext";
import styles from "./family.module.css";
import type { Outdated } from "./MemberDialog";
import {
  type Invitation,
  inInvitationOrder,
  inviteeError,
  isExpired,
  type Member,
  shortDate,
} from "./rules";

const t = texts.invitations;

type Role = Member["role"];
type Props = { familyId: string; members: Member[]; onOutdated: (why: Outdated) => void };

/** El backend ya no lo permite: lo resuelve «Mi familia». */
function outdatedBy(failure: unknown): Outdated | undefined {
  const code = errorCode(failure);
  if (code.endsWith(".INSUFFICIENT_ROLE")) return "noPermission";
  return code.endsWith(".NOT_A_MEMBER") ? "notMember" : undefined;
}

const isGone = (failure: unknown) => /\.INVITATION_NOT_(FOUND|PENDING)$/.test(errorCode(failure));

/** Solo para el Propietario. */
export function SentInvitations({ familyId, members, onOutdated }: Props) {
  const { session } = useSession();
  const path = `/api/families/${familyId}/invitations`;
  const { data, failed, reload, update } = useResource<Invitation[]>(path);
  const [inviting, setInviting] = useState(false);
  const [revoking, setRevoking] = useState<Invitation>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string>();
  const [error, setError] = useState<string>();

  const clear = () => {
    setNotice(undefined);
    setError(undefined);
  };

  const drop = (id: string) => update((list) => list.filter((one) => one.id !== id));

  const remove = (invitation: Invitation) =>
    session.request(`/api/invitations/${invitation.id}`, { method: "DELETE" });

  const failedWith = (failure: unknown) => {
    const why = outdatedBy(failure);
    if (why) onOutdated(why);
    else if (isGone(failure)) {
      setError(t.sentGone);
      reload();
    } else setError(problemText(failure));
  };

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    clear();
    try {
      await action();
    } catch (failure) {
      failedWith(failure);
    }
    setBusy(false);
  }

  const again = (old: Invitation) =>
    run(async () => {
      try {
        await session.request(path, {
          method: "POST",
          body: { email: old.invitedEmail, role: old.role },
        });
      } catch (failure) {
        if (!errorCode(failure).endsWith(".INVITATION_ALREADY_PENDING")) throw failure;
      }
      // la vencida sobra; si no se puede borrar, seguirá en la lista
      await remove(old).then(
        () => drop(old.id),
        () => {},
      );
      setNotice(t.invited(old.invitedEmail));
      reload();
    });

  const discard = (old: Invitation) =>
    run(async () => {
      await remove(old);
      drop(old.id);
      reload();
    });

  const action = (label: string, name: string, onClick: (button: HTMLButtonElement) => void) => (
    <button
      type="button"
      className={styles.action}
      aria-label={name}
      aria-disabled={busy}
      onClick={(event) => onClick(event.currentTarget)}
    >
      {label}
    </button>
  );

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
    if (!data.length) return <p>{t.noneSent}</p>;
    return (
      <ul className={styles.list} aria-label={t.sentTitle}>
        {inInvitationOrder(data).map((invitation) => {
          const { id, invitedEmail: email } = invitation;
          const expired = isExpired(invitation);
          return (
            <li key={id} className={styles.row}>
              <span className={styles.who}>
                <strong>{email}</strong>
                <small>{texts.header.roles[invitation.role]}</small>
                <small>{expired ? t.expired : t.until(shortDate(invitation.expiresAt))}</small>
              </span>
              <span className={styles.actions}>
                {expired ? (
                  <>
                    {action(t.again, t.againOf(email), () => again(invitation))}
                    {action(t.remove, t.removeOf(email), () => discard(invitation))}
                  </>
                ) : (
                  action(t.revoke, t.revokeOf(email), (button) => {
                    button.focus();
                    clear();
                    setRevoking(invitation);
                  })
                )}
              </span>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <>
      <h2>{t.sentTitle}</h2>
      {list()}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        className={styles.action}
        onClick={(event) => {
          event.currentTarget.focus();
          clear();
          setInviting(true);
        }}
      >
        {t.invite}
      </button>
      {inviting && (
        <InviteDialog
          path={path}
          members={members}
          invitations={data ?? []}
          onClose={() => setInviting(false)}
          onDone={(email) => {
            setInviting(false);
            setNotice(t.invited(email));
            reload();
          }}
          onOutdated={(why) => {
            setInviting(false);
            onOutdated(why);
          }}
        />
      )}
      {revoking && (
        <RevokeDialog
          invitation={revoking}
          remove={() => remove(revoking)}
          onClose={() => setRevoking(undefined)}
          onDone={() => {
            drop(revoking.id);
            setRevoking(undefined);
            reload();
          }}
          onFailure={(failure) => {
            setRevoking(undefined);
            failedWith(failure);
          }}
        />
      )}
    </>
  );
}

type InviteProps = {
  path: string;
  members: Member[];
  invitations: Invitation[];
  onClose: () => void;
  onDone: (email: string) => void;
  onOutdated: (why: Outdated) => void;
};

function InviteDialog(props: InviteProps) {
  const { path, members, invitations, onClose, onDone, onOutdated } = props;
  const { session } = useSession();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("MEMBER");
  const [fieldError, setFieldError] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  // un envío sin respuesta puede haberse aplicado
  const unanswered = useRef<string>(undefined);

  async function save() {
    const address = email.trim();
    const problem = inviteeError(address, members, invitations);
    setFieldError(problem);
    if (problem) return;

    setBusy(true);
    setError(undefined);
    try {
      await session.request(path, { method: "POST", body: { email: address, role } });
      onDone(address);
    } catch (failure) {
      const code = errorCode(failure);
      const pending = code.endsWith(".INVITATION_ALREADY_PENDING");
      if (pending && unanswered.current === address) return onDone(address);
      setBusy(false);
      const why = outdatedBy(failure);
      if (why) onOutdated(why);
      else if (pending) setFieldError(t.alreadyInvited);
      else if (code.endsWith(".ALREADY_MEMBER")) setFieldError(t.alreadyMember);
      else if (code.endsWith(".INVALID_EMAIL")) setFieldError(texts.auth.errors.emailInvalid);
      else {
        if (!(failure instanceof ApiError) || failure.kind !== "api") unanswered.current = address;
        setError(problemText(failure));
      }
    }
  }

  return (
    <FormDialog
      title={t.inviteTitle}
      submitLabel={t.inviteSubmit}
      dirty={!!email}
      busy={busy}
      error={error}
      onSubmit={save}
      onClose={onClose}
    >
      <TextField
        label={texts.auth.email}
        type="email"
        value={email}
        maxLength={255}
        autoComplete="off"
        error={fieldError}
        onChange={(event) => {
          setEmail(event.target.value);
          setFieldError(undefined);
        }}
      />
      <label className={styles.field}>
        {t.role}
        <select value={role} onChange={(event) => setRole(event.target.value as Role)}>
          <option value="MEMBER">{texts.header.roles.MEMBER}</option>
          <option value="OWNER">{texts.header.roles.OWNER}</option>
        </select>
      </label>
      <p>{t.noEmail}</p>
    </FormDialog>
  );
}

type RevokeProps = {
  invitation: Invitation;
  remove: () => Promise<unknown>;
  onClose: () => void;
  onDone: () => void;
  onFailure: (failure: unknown) => void;
};

function RevokeDialog({ invitation, remove, onClose, onDone, onFailure }: RevokeProps) {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    setError(undefined);
    try {
      await remove();
      onDone();
    } catch (failure) {
      setBusy(false);
      if (isGone(failure) || outdatedBy(failure)) onFailure(failure);
      else setError(problemText(failure));
    }
  }

  return (
    <FormDialog
      title={t.revokeOf(invitation.invitedEmail)}
      dirty={false}
      busy={busy}
      error={error}
      submitLabel={t.revoke}
      onSubmit={confirm}
      onClose={onClose}
    >
      <p>{t.revokeMessage(invitation.invitedEmail)}</p>
    </FormDialog>
  );
}
