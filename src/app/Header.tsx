// src/app/Header.tsx
import type { Ref } from "react";
import { AccountMenu } from "../features/auth/AccountMenu";
import { texts } from "../shared/i18n/es";
import { Icon } from "../shared/ui/Icon";
import styles from "./Layout.module.css";
import { sampleHeader } from "./sample-header";

type HeaderProps = {
  menuOpen: boolean;
  menuButtonRef: Ref<HTMLButtonElement>;
  onToggleMenu: () => void;
};

export function Header({ menuOpen, menuButtonRef, onToggleMenu }: HeaderProps) {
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
      {/* Selector y notificaciones todavía sin acciones. */}
      <button type="button" className={styles.family}>
        <span className={styles.familyText}>
          <span className={styles.visuallyHidden}>{texts.header.activeFamily} </span>
          <strong>{sampleHeader.familyName}</strong>
          <span>{sampleHeader.role}</span>
        </span>
        <Icon name="expand" />
      </button>
      <button type="button" className={styles.iconButton} aria-label={texts.header.notifications}>
        <Icon name="notifications" />
      </button>
      <AccountMenu initial={sampleHeader.initial} buttonClassName={styles.avatar} />
    </header>
  );
}
