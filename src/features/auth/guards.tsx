import { Navigate, Outlet, useLocation } from "react-router";
import { texts } from "../../shared/i18n/es";
import styles from "./auth.module.css";
import { LOGIN_PATH } from "./paths";
import { useSession } from "./SessionContext";
import type { SessionState } from "./session";

/** Sección que se pidió antes de iniciar sesión. Solo direcciones internas. */
function requestedPath(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === "string" && /^\/(?![/\\])/.test(from) ? from : "/";
}

export function RequireSession() {
  const { state } = useSession();
  const { pathname, search, hash } = useLocation();

  if (state.status === "signedIn") return <Outlet />;
  if (state.status === "signedOut") {
    const from = state.loggedOut ? undefined : `${pathname}${search}${hash}`;
    return <Navigate to={LOGIN_PATH} replace state={{ from }} />;
  }
  return <Pending state={state} />;
}

export function PublicOnly() {
  const { state } = useSession();
  const location = useLocation();

  if (state.status === "signedIn") return <Navigate to={requestedPath(location.state)} replace />;
  if (state.status === "signedOut") return <Outlet />;
  return <Pending state={state} />;
}

function Pending({
  state,
}: {
  state: Extract<SessionState, { status: "checking" | "unreachable" }>;
}) {
  const { session } = useSession();

  return (
    <main className={styles.page}>
      {state.status === "checking" ? (
        <div role="status">
          <p>{texts.auth.checking}</p>
          {state.slow && <p>{texts.auth.slow}</p>}
        </div>
      ) : (
        <div role="alert">
          <p>{state.error === "network" ? texts.auth.errors.offline : texts.auth.errors.generic}</p>
          <button type="button" className={styles.primary} onClick={() => session.start()}>
            {texts.auth.retry}
          </button>
        </div>
      )}
    </main>
  );
}
