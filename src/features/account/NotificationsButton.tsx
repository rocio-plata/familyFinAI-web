import { useCallback, useRef, useState } from "react";
import { texts } from "../../shared/i18n/es";
import { Icon } from "../../shared/ui/Icon";
import { useDismiss } from "../../shared/ui/useDismiss";
import { useAccount } from "./AccountContext";
import styles from "./account.module.css";

const t = texts.header;

export function NotificationsButton() {
  const { unread } = useAccount();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useDismiss(
    open,
    containerRef,
    useCallback(() => setOpen(false), []),
    buttonRef,
  );

  return (
    <div ref={containerRef} className={styles.bellContainer}>
      <button
        type="button"
        ref={buttonRef}
        className={styles.bell}
        aria-label={unread > 0 ? t.unread(unread) : t.notifications}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="notifications" />
        {unread > 0 && <span className={styles.badge}>{unread}</span>}
      </button>
      {/* la región existe siempre para que su contenido se anuncie al aparecer */}
      <div role="status">{open && <p className={styles.popover}>{t.notificationsInApp}</p>}</div>
    </div>
  );
}
