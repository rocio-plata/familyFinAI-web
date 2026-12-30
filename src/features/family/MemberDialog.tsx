import { useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { useSession } from "../auth/SessionContext";
import { type Member, memberName } from "./rules";

const t = texts.family;

export type Action = "role" | "remove" | "leave";
/** Lo que el backend ya no permite: se avisa fuera del diálogo y se vuelve a pedir todo. */
export type Outdated = "noPermission" | "memberGone" | "notMember";

type Props = {
  familyId: string;
  familyName: string;
  member: Member;
  action: Action;
  self: boolean;
  /** Es el único Propietario: su rol no puede cambiar. */
  lastOwner: boolean;
  onClose: () => void;
  onDone: () => void;
  onOutdated: (why: Outdated) => void;
};

export function MemberDialog(props: Props) {
  const { familyId, member, action, self, onClose, onDone, onOutdated } = props;
  const { session } = useSession();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const name = memberName(member);
  const blocked = action === "role" && props.lastOwner;
  const newRole = member.role === "OWNER" ? "MEMBER" : "OWNER";

  async function confirm() {
    setBusy(true);
    setError(undefined);
    const path = `/api/families/${familyId}/members/${member.userId}`;
    try {
      if (action === "role") {
        await session.request(`${path}/role`, { method: "PATCH", body: { newRole } });
      } else await session.request(path, { method: "DELETE" });
      onDone();
    } catch (failure) {
      setBusy(false);
      const code = errorCode(failure);
      if (code.endsWith(".INSUFFICIENT_ROLE")) onOutdated("noPermission");
      else if (code.endsWith(".NOT_A_MEMBER")) onOutdated("notMember");
      else if (code.endsWith(".MEMBER_NOT_FOUND")) onOutdated("memberGone");
      else if (code.endsWith(".CANNOT_REMOVE_LAST_OWNER")) setError(t.lastOwner);
      else setError(problemText(failure));
    }
  }

  const { title, message, submitLabel } = {
    role: {
      title: t.changeRole,
      message: newRole === "OWNER" ? t.toOwner(name) : self ? t.selfToMember : t.toMember(name),
      submitLabel: t.changeRole,
    },
    remove: { title: t.removeOf(name), message: t.removeMessage, submitLabel: t.remove },
    leave: {
      title: t.leaveTitle(props.familyName),
      message: t.leaveMessage,
      submitLabel: t.leaveConfirm,
    },
  }[action];

  return (
    <FormDialog
      title={title}
      dirty={false}
      busy={busy}
      error={error}
      submitLabel={blocked ? null : submitLabel}
      cancelLabel={blocked ? texts.paymentMethods.understood : undefined}
      onSubmit={confirm}
      onClose={onClose}
    >
      <p>{blocked ? t.lastOwner : message}</p>
    </FormDialog>
  );
}
