import { useEffect, useRef, useState } from "react";
import { texts } from "../../shared/i18n/es";
import { ApiError } from "./api";
import styles from "./auth.module.css";
import { LogoutDialog } from "./LogoutDialog";
import { useSession } from "./SessionContext";

export function AccountMenu({
  initial,
  buttonClassName,
}: {
  initial: string;
  buttonClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { session } = useSession();

  // Escape devuelve el foco al avatar; un clic fuera solo cierra.
  useEffect(() => {
    if (!open) return;
    containerRef.current?.querySelector<HTMLButtonElement>("#account-menu button")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={styles.account}>
      <button
        type="button"
        ref={buttonRef}
        className={buttonClassName}
        aria-label={texts.header.profile}
        aria-expanded={open}
        aria-controls="account-menu"
        onClick={() => setOpen(!open)}
      >
        {initial}
      </button>
      {open && (
        <div id="account-menu" className={styles.menu}>
          <button
            type="button"
            className={styles.menuItem}
            onClick={() => {
              setOpen(false);
              // el diálogo devuelve el foco a quien lo tenía al abrirse
              buttonRef.current?.focus();
              setConfirming(true);
            }}
          >
            {texts.auth.logout}
          </button>
        </div>
      )}
      {confirming && (
        <LogoutDialog
          onCancel={() => setConfirming(false)}
          onConfirm={async () => {
            try {
              await session.logout();
            } catch (error) {
              const offline = error instanceof ApiError && error.kind === "network";
              return offline ? texts.auth.logoutOffline : texts.auth.errors.generic;
            }
          }}
        />
      )}
    </div>
  );
}
