import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { texts } from "../../shared/i18n/es";
import { useDismiss } from "../../shared/ui/useDismiss";
import styles from "./auth.module.css";
import { LogoutFlow } from "./LogoutFlow";
import { PROFILE_PATH } from "./paths";

export function AccountMenu({
  initial,
  buttonClassName,
}: {
  initial: ReactNode;
  buttonClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useDismiss(
    open,
    containerRef,
    useCallback(() => setOpen(false), []),
    buttonRef,
  );

  useEffect(() => {
    if (open) containerRef.current?.querySelector<HTMLElement>("#account-menu a")?.focus();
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
          <Link to={PROFILE_PATH} className={styles.menuItem} onClick={() => setOpen(false)}>
            {texts.header.profileLink}
          </Link>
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
      {confirming && <LogoutFlow onCancel={() => setConfirming(false)} />}
    </div>
  );
}
