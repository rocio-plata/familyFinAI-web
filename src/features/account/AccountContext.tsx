import { createContext, type ReactNode, useContext } from "react";
import { useResource } from "./useResource";

export type Profile = { email: string; displayName: string };

type Account = {
  /** `undefined` mientras no se ha podido cargar. */
  profile?: Profile;
  profileFailed: boolean;
  reloadProfile: () => void;
  /** El nombre ya guardado en el backend. */
  setDisplayName: (displayName: string) => void;
  unread: number;
  reloadUnread: () => void;
};

const AccountContext = createContext<Account | null>(null);

/** Datos de la cuenta, solo en memoria: se descartan con la sesión. */
export function AccountProvider({ children }: { children: ReactNode }) {
  const profile = useResource<Profile>("/api/me/profile");
  const unread = useResource<{ count: number }>("/api/me/notifications/unread-count");
  const value = {
    profile: profile.data,
    profileFailed: profile.failed,
    reloadProfile: profile.reload,
    setDisplayName: (displayName: string) => profile.update((data) => ({ ...data, displayName })),
    unread: unread.data?.count ?? 0,
    reloadUnread: unread.reload,
  };
  return <AccountContext value={value}>{children}</AccountContext>;
}

export function useAccount() {
  const account = useContext(AccountContext);
  if (!account) throw new Error("Falta AccountProvider");
  return account;
}
