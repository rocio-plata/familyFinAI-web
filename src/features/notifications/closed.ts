import { errorCode } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";

const t = texts.invitations;

/** Por qué una invitación ya no se puede responder, o nada si el fallo es pasajero. */
export function closedText(failure: unknown) {
  const code = errorCode(failure);
  if (/\.(INVITATION_(NOT_FOUND|EXPIRED|NOT_PENDING)|FAMILY_NOT_FOUND)$/.test(code)) return t.gone;
  if (code.endsWith(".INVITATION_NOT_FOR_USER")) return t.notForYou;
  return code.endsWith(".ALREADY_MEMBER") ? t.memberAlready : undefined;
}
