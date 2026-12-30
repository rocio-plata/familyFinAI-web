// src/app/Layout.tsx
import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { FamilyNotices } from "../features/account/FamilyNotices";
import { PROFILE_PATH } from "../features/auth/paths";
import { NOTIFICATIONS_PATH } from "../features/notifications/paths";
import { texts } from "../shared/i18n/es";
import { Header } from "./Header";
import styles from "./Layout.module.css";
import { Sidebar } from "./Sidebar";
import { sections } from "./sections";

export function Layout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const section = sections.find(
      (item) =>
        item.path === pathname || (item.path !== "/" && pathname.startsWith(`${item.path}/`)),
    );
    const titles: Record<string, string> = {
      [PROFILE_PATH]: texts.header.profileLink,
      [NOTIFICATIONS_PATH]: texts.notifications.title,
    };
    const other = titles[pathname] ?? texts.notFound.title;
    document.title = `${section?.label ?? other} · ${texts.appName}`;
  }, [pathname]);

  // El menú plegable recibe el foco al abrirse y Escape lo devuelve a su botón.
  useEffect(() => {
    if (!menuOpen) return;
    menuRef.current?.querySelector("a")?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  const closeMenu = () => {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  };

  const selectSection = () => {
    if (!menuOpen) return;
    setMenuOpen(false);
    mainRef.current?.focus();
  };

  return (
    <div className={styles.layout}>
      {/* biome-ignore lint/a11y/useValidAnchor: es un enlace de salto; el foco se mueve sin añadir historial. */}
      <a
        href="#contenido"
        className={styles.skipLink}
        onClick={(event) => {
          event.preventDefault();
          mainRef.current?.focus();
        }}
      >
        {texts.skipToContent}
      </a>
      <Sidebar ref={menuRef} open={menuOpen} onSelect={selectSection} onClose={closeMenu} />
      {menuOpen && (
        <button
          type="button"
          className={styles.backdrop}
          tabIndex={-1}
          aria-hidden="true"
          onClick={closeMenu}
        />
      )}
      <div className={styles.column}>
        <Header
          menuOpen={menuOpen}
          menuButtonRef={menuButtonRef}
          onToggleMenu={() => setMenuOpen((open) => !open)}
        />
        <main id="contenido" ref={mainRef} tabIndex={-1} className={styles.main}>
          <FamilyNotices />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
