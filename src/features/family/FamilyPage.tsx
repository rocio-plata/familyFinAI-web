import { type RefObject, useContext, useEffect, useRef, useState } from "react";
import { errorCode } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { SubtitleContext } from "../../shared/ui/SubtitleContext";
import { type Family, useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { CurrencySection } from "./CurrencySection";
import { DefaultMethodSection } from "./DefaultMethodSection";
import { DeleteFamilyDialog } from "./DeleteFamilyDialog";
import styles from "./family.module.css";
import { type Action, MemberDialog, type Outdated } from "./MemberDialog";
import { RenameFamilyDialog } from "./RenameFamilyDialog";
import { inMemberOrder, type Member, memberName } from "./rules";
import { SentInvitations } from "./SentInvitations";

const t = texts.family;

export function FamilyPage() {
  const { active } = useFamilies();
  const subtitle = useContext(SubtitleContext);
  const title = useRef<HTMLHeadingElement>(null);
  // aquí y no en el detalle: sobrevive a que cambie la familia al salir
  const [notice, setNotice] = useState<string>();

  return (
    <div className={styles.page}>
      <h1 ref={title} tabIndex={-1}>
        {t.mine}
      </h1>
      {subtitle && <p>{subtitle}</p>}
      {notice && (
        <p role="status" className={styles.notice}>
          {notice}
        </p>
      )}
      {active && (
        <Detail key={active.familyId} family={active} title={title} onNotice={setNotice} />
      )}
    </div>
  );
}

type Props = {
  family: Family;
  title: RefObject<HTMLHeadingElement | null>;
  onNotice: (notice?: string) => void;
};

function Detail({ family, title, onNotice }: Props) {
  const { familyId, name } = family;
  const { families = [], userId, reload: reloadFamilies, leave, rename } = useFamilies();
  const { data, failed, error, reload, update } = useResource<Member[]>(
    `/api/families/${familyId}/members`,
  );
  const [pending, setPending] = useState<{ member: Member; action: Action }>();

  const [dialog, setDialog] = useState<"rename" | "delete">();

  const notMember = errorCode(error).endsWith(".NOT_A_MEMBER");
  useEffect(() => {
    if (notMember) reloadFamilies();
  }, [notMember, reloadFamilies]);

  if (!data) {
    return failed ? (
      <div role="alert">
        <p>{t.membersError}</p>
        <button type="button" className={styles.action} onClick={reload}>
          {texts.auth.retry}
        </button>
      </div>
    ) : (
      <p role="status">{t.loadingMembers}</p>
    );
  }

  const owner = family.role === "OWNER";
  const members = inMemberOrder(data, userId);
  const me = data.find((member) => member.userId === userId);
  const soleOwner = owner && data.filter(({ role }) => role === "OWNER").length === 1;
  const cannotLeave = families.length <= 1 ? t.onlyFamily : soleOwner ? t.onlyOwner : undefined;

  const open = (button: HTMLButtonElement, member: Member, action: Action) => {
    // Safari no enfoca al pulsar, y el diálogo devuelve el foco a quien lo tenía
    button.focus();
    onNotice(undefined);
    setPending({ member, action });
  };

  const show = (button: HTMLButtonElement, what: "rename" | "delete") => {
    button.focus();
    onNotice(undefined);
    setDialog(what);
  };

  const refresh = () => {
    reload();
    reloadFamilies();
  };

  const done = () => {
    if (!pending) return;
    const { member, action } = pending;
    setPending(undefined);
    if (action === "leave") {
      onNotice(t.left(name));
      leave(familyId);
    } else {
      if (action === "remove") {
        update((list) => list.filter((one) => one.userId !== member.userId));
      }
      refresh();
    }
    title.current?.focus();
  };

  const outdated = (why: Outdated) => {
    setPending(undefined);
    setDialog(undefined);
    // quien ya no pertenece ve el aviso de familia perdida
    if (why !== "notMember") onNotice(t[why]);
    refresh();
    title.current?.focus();
  };

  const action = (label: string, accessible: string, member: Member, kind: Action) => (
    <button
      type="button"
      className={styles.action}
      aria-label={accessible}
      onClick={(event) => open(event.currentTarget, member, kind)}
    >
      {label}
    </button>
  );

  return (
    <>
      <p>{t.summary(family.defaultCurrency ?? "CLP", data.length)}</p>
      {owner && (
        <button
          type="button"
          className={styles.action}
          onClick={(event) => show(event.currentTarget, "rename")}
        >
          {t.rename}
        </button>
      )}

      <h2>{t.membersTitle}</h2>
      <ul className={styles.list} aria-label={t.membersTitle}>
        {members.map((member) => (
          <li key={member.userId} className={styles.row}>
            <span className={styles.who}>
              <strong>{memberName(member)}</strong>
              {member.userId === userId && <span className={styles.you}>{t.you}</span>}
              <small>{texts.header.roles[member.role]}</small>
              {owner && member.email && <small>{member.email}</small>}
            </span>
            {owner && (
              <span className={styles.actions}>
                {action(t.changeRole, t.changeRoleOf(memberName(member)), member, "role")}
                {member.userId !== userId &&
                  action(t.remove, t.removeOf(memberName(member)), member, "remove")}
              </span>
            )}
          </li>
        ))}
      </ul>

      {owner && <SentInvitations familyId={familyId} members={data} onOutdated={outdated} />}
      {owner && (
        <CurrencySection
          familyId={familyId}
          currency={family.defaultCurrency ?? "CLP"}
          onChanged={reloadFamilies}
          onOutdated={outdated}
        />
      )}
      <DefaultMethodSection familyId={familyId} />

      <h2>{t.rolesTitle}</h2>
      <p>{t.ownerRole}</p>
      <p>{t.memberRole}</p>

      {me && (
        <>
          <button
            type="button"
            className={styles.action}
            disabled={!!cannotLeave}
            aria-describedby={cannotLeave && "cannot-leave"}
            onClick={(event) => open(event.currentTarget, me, "leave")}
          >
            {t.leave}
          </button>
          {cannotLeave && <p id="cannot-leave">{cannotLeave}</p>}
        </>
      )}

      {owner && (
        <section className={styles.dangerZone} aria-labelledby="delete-family">
          <h2 id="delete-family">{t.delete}</h2>
          <p id="delete-family-hint">{families.length > 1 ? t.deleteHint : t.deleteOnlyFamily}</p>
          <button
            type="button"
            className={styles.action}
            disabled={families.length <= 1}
            aria-describedby="delete-family-hint"
            onClick={(event) => show(event.currentTarget, "delete")}
          >
            {t.delete}
          </button>
        </section>
      )}

      {owner && dialog === "rename" && (
        <RenameFamilyDialog
          family={family}
          onClose={() => setDialog(undefined)}
          onDone={(newName) => {
            setDialog(undefined);
            onNotice(t.renamed(newName));
            rename(familyId, newName);
          }}
          onOutdated={outdated}
        />
      )}
      {owner && dialog === "delete" && (
        <DeleteFamilyDialog
          family={family}
          onClose={() => setDialog(undefined)}
          onOutdated={outdated}
        />
      )}
      {pending && (
        <MemberDialog
          familyId={familyId}
          familyName={name}
          member={pending.member}
          action={pending.action}
          self={pending.member.userId === userId}
          lastOwner={soleOwner && pending.member.userId === userId}
          onClose={() => setPending(undefined)}
          onDone={done}
          onOutdated={outdated}
        />
      )}
    </>
  );
}
