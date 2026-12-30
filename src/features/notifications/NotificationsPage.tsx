import { useRef, useState } from "react";
import { problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { useAccount } from "../account/AccountContext";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { useSession } from "../auth/SessionContext";
import styles from "../family/family.module.css";
import { shortDate } from "../family/rules";
import { closedText } from "./closed";
import { DeclineDialog } from "./DeclineDialog";
import { type AppNotification, moment, shown, stateOf } from "./rules";

const t = texts.notifications;
const answers = texts.invitations;

type Received = Extract<AppNotification, { type: "INVITATION_RECEIVED" }>;

const who = ({ actor }: AppNotification) => actor?.displayName || answers.someone;

function message(item: AppNotification) {
  const family = item.family.name;
  if (item.type === "INVITATION_RECEIVED") {
    return t.invites(who(item), family, texts.header.roles[item.invitation.role]);
  }
  const say = item.type === "INVITATION_ACCEPTED" ? t.accepted : t.declined;
  return say(who(item), family);
}

export function NotificationsPage() {
  const { session } = useSession();
  const { families, active, reload: reloadFamilies, select } = useFamilies();
  const { reloadUnread } = useAccount();
  const { data, failed, reload, update } = useResource<{ items: AppNotification[] }>(
    "/api/me/notifications?limit=20&offset=0",
  );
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

  /** Deja de ofrecer acciones; el foco pasa al título porque sus botones desaparecen. */
  const settled = (id: string, status?: string) => {
    if (status) {
      update(({ items }) => ({
        items: items.map((item) =>
          item.id === id && item.type === "INVITATION_RECEIVED"
            ? { ...item, isRead: true, invitation: { ...item.invitation, status } }
            : item,
        ),
      }));
    }
    reload();
    reloadUnread();
    title.current?.focus();
  };

  const respond = (item: Received, answer: "accept" | "decline") =>
    session.request(`/api/invitations/${item.invitation.id}/${answer}`, { method: "POST" });

  async function accept(item: Received) {
    if (busy) return;
    setBusy(true);
    clear();
    try {
      await respond(item, "accept");
      setAccepted(item);
      reloadFamilies();
      settled(item.id, "ACCEPTED");
    } catch (failure) {
      const closed = closedText(failure);
      setError(closed ?? problemText(failure));
      if (closed) {
        reloadFamilies();
        settled(item.id);
      }
    }
    setBusy(false);
  }

  // solo cuando ya está en la lista y no es la que se ve
  const canSwitch =
    accepted &&
    accepted.family.id !== active?.familyId &&
    families?.some(({ familyId }) => familyId === accepted.family.id);

  const actions = (item: Received) => {
    const name = item.family.name;
    return (
      <span className={styles.actions}>
        <button
          type="button"
          className={styles.action}
          aria-label={answers.acceptOf(name)}
          aria-disabled={busy}
          onClick={() => accept(item)}
        >
          {answers.accept}
        </button>
        <button
          type="button"
          className={styles.action}
          aria-label={answers.declineOf(name)}
          aria-disabled={busy}
          onClick={(event) => {
            if (busy) return;
            event.currentTarget.focus();
            clear();
            setDeclining(item);
          }}
        >
          {answers.decline}
        </button>
      </span>
    );
  };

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
    const items = shown(data.items);
    if (!items.length) return <p>{t.none}</p>;
    return (
      <ul className={styles.list} aria-label={t.title}>
        {items.map((item) => {
          const state = item.type === "INVITATION_RECEIVED" ? stateOf(item.invitation) : undefined;
          return (
            <li key={item.id} className={styles.row}>
              <span className={styles.who}>
                <strong>{message(item)}</strong>
                {!item.isRead && <span className={styles.you}>{t.unread}</span>}
                <small>{moment(item.createdAt)}</small>
                {item.type === "INVITATION_RECEIVED" && (
                  <small>
                    {state === "PENDING"
                      ? answers.until(shortDate(item.invitation.expiresAt))
                      : t.states[state as keyof typeof t.states]}
                  </small>
                )}
              </span>
              {item.type === "INVITATION_RECEIVED" && state === "PENDING" && actions(item)}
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
          <p>{answers.accepted(accepted.family.name)}</p>
          {canSwitch && (
            <button
              type="button"
              className={styles.action}
              onClick={() => {
                select(accepted.family.id);
                clear();
                title.current?.focus();
              }}
            >
              {answers.switchTo}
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
      {declining && (
        <DeclineDialog
          familyName={declining.family.name}
          respond={() => respond(declining, "decline")}
          onClose={() => setDeclining(undefined)}
          onDone={(closed) => {
            setDeclining(undefined);
            if (closed) setError(closed);
            else setNotice(answers.declined(declining.family.name));
            settled(declining.id, closed ? undefined : "DECLINED");
          }}
        />
      )}
    </div>
  );
}
