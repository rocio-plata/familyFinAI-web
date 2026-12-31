// src/app/Sidebar.tsx
import type { Ref } from "react";
import { NavLink } from "react-router";
import { texts } from "../shared/i18n/es";
import { Icon } from "../shared/ui/Icon";
import styles from "./Layout.module.css";
import { sections } from "./sections";

type SidebarProps = {
  open: boolean;
  ref: Ref<HTMLElement>;
  onSelect: () => void;
  onClose: () => void;
};

export function Sidebar({ open, ref, onSelect, onClose }: SidebarProps) {
  return (
    <nav
      id="menu"
      ref={ref}
      aria-label={texts.menu.label}
      className={`${styles.sidebar} ${open ? styles.sidebarOpen : ""}`}
    >
      {/* Solo visible con el menú plegable: el panel tapa el botón de la cabecera. */}
      <button
        type="button"
        className={`${styles.iconButton} ${styles.closeButton}`}
        aria-label={texts.menu.close}
        onClick={onClose}
      >
        <Icon name="close" />
      </button>
      <p className={styles.brand}>
        <picture>
          <source srcSet="/icon-dark.svg" media="(prefers-color-scheme: dark)" />
          <img src="/icon.svg" alt="" width="40" height="40" />
        </picture>
        {texts.appName}
      </p>
      <ul>
        {sections.map((section) => (
          <li key={section.path}>
            <NavLink
              to={section.path}
              end={section.path !== "/ia"}
              className={styles.link}
              onClick={onSelect}
            >
              <Icon name={section.icon} />
              {section.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
