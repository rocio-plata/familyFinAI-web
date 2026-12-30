// src/app/Header.tsx
import type { Ref } from "react";
import { useAccount } from "../features/account/AccountContext";
import { FamilySelector } from "../features/account/FamilySelector";
import { NotificationsButton } from "../features/account/NotificationsButton";
import { AccountMenu } from "../features/auth/AccountMenu";
import { texts } from "../shared/i18n/es";
import { Icon } from "../shared/ui/Icon";
import styles from "./Layout.module.css";

type HeaderProps = {
  menuOpen: boolean;
  menuButtonRef: Ref<HTMLButtonElement>;
  onToggleMenu: () => void;
};

export function Header({ menuOpen, menuButtonRef, onToggleMenu }: HeaderProps) {
  const { profile } = useAccount();
  // por caracteres, para no partir un emoji
  const initial = Array.from(profile?.displayName.trim() ?? "")[0]?.toUpperCase();

  return (
    <header className={styles.header}>
      <button
        type="button"
        ref={menuButtonRef}
        className={`${styles.iconButton} ${styles.menuButton}`}
        aria-label={texts.menu.open}
        aria-expanded={menuOpen}
        aria-controls="menu"
        onClick={onToggleMenu}
      >
        <Icon name="menu" />
      </button>
      <FamilySelector />
      <NotificationsButton />
      <AccountMenu initial={initial ?? <Icon name="person" />} buttonClassName={styles.avatar} />
    </header>
  );
}
