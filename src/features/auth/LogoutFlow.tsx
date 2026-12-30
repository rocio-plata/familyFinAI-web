import { texts } from "../../shared/i18n/es";
import { ApiError } from "./api";
import { LogoutDialog } from "./LogoutDialog";
import { useSession } from "./SessionContext";

type Props = { everywhere?: boolean; onCancel: () => void };

/** Confirmación que cierra la sesión de este navegador o las de todos los dispositivos. */
export function LogoutFlow({ everywhere, onCancel }: Props) {
  const { session } = useSession();

  return (
    <LogoutDialog
      everywhere={everywhere}
      onCancel={onCancel}
      onConfirm={async () => {
        try {
          await (everywhere ? session.logoutAll() : session.logout());
        } catch (error) {
          const offline = error instanceof ApiError && error.kind === "network";
          return offline ? texts.auth.logoutOffline : texts.auth.errors.generic;
        }
      }}
    />
  );
}
