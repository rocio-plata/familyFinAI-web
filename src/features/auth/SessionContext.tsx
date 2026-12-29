import { createContext, type ReactNode, useContext, useSyncExternalStore } from "react";
import type { Session } from "./session";

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ session, children }: { session: Session; children: ReactNode }) {
  return <SessionContext value={session}>{children}</SessionContext>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("Falta SessionProvider");
  const state = useSyncExternalStore(session.subscribe, session.getState);
  return { session, state };
}
