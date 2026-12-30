import { Link } from "react-router";
import { texts } from "../../shared/i18n/es";
import { Icon } from "../../shared/ui/Icon";
import { NOTIFICATIONS_PATH } from "../notifications/paths";
import { useAccount } from "./AccountContext";
import styles from "./account.module.css";

const t = texts.header;

export function NotificationsButton() {
  const { unread } = useAccount();
  return (
    <div className={styles.bellContainer}>
      <Link
        to={NOTIFICATIONS_PATH}
        className={styles.bell}
        aria-label={unread > 0 ? t.unread(unread) : t.notifications}
      >
        <Icon name="notifications" />
        {unread > 0 && <span className={styles.badge}>{unread}</span>}
      </Link>
    </div>
  );
}
