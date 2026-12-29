import { createSession, type Session, type SessionChannel, type SessionLock } from "./session";

const NAME = "familyfin-session";

/** Sesión de la aplicación, con los recursos del navegador. */
export function createBrowserSession(): Session {
  const lock: SessionLock = (task) => navigator.locks.request(NAME, task);
  return createSession({
    fetch: (input, init) => window.fetch(input, init),
    channel: new BroadcastChannel(NAME) as SessionChannel,
    lock,
  });
}
