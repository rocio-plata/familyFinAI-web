import { useState } from "react";
import { Link } from "react-router";
import { texts } from "../../shared/i18n/es";
import { NewFamilyDialog } from "../family/NewFamilyDialog";
import { NOTIFICATIONS_PATH } from "../notifications/paths";
import styles from "./account.module.css";
import { useFamilies } from "./FamiliesContext";

const t = texts.header;

/** Avisos sobre las familias, encima del contenido de la sección. */
export function FamilyNotices() {
  const { families, active, failed, lost, deleted, reload, dismissLost } = useFamilies();
  const [creating, setCreating] = useState(false);

  if (!families && failed) {
    return (
      <div role="alert" className={styles.notice}>
        <p>{t.familiesError}</p>
        <button type="button" className={styles.action} onClick={reload}>
          {texts.auth.retry}
        </button>
      </div>
    );
  }
  if (lost || deleted) {
    const what = deleted ? t.familyDeleted(deleted) : t.familyGone;
    return (
      <div role="status" className={styles.notice}>
        <p>{active ? `${what} ${t.nowViewing(active.name)}` : what}</p>
        <button type="button" className={styles.action} onClick={dismissLost}>
          {t.dismiss}
        </button>
      </div>
    );
  }
  const none = families?.length === 0;
  // el diálogo se mantiene aunque la lista ya tenga la familia recién creada
  if (!none && !creating) return null;
  return (
    <div className={styles.notice}>
      {none && <p>{t.noFamiliesDetail}</p>}
      {none && (
        <button
          type="button"
          className={styles.action}
          onClick={(event) => {
            event.currentTarget.focus();
            setCreating(true);
          }}
        >
          {texts.family.create}
        </button>
      )}
      {none && <Link to={NOTIFICATIONS_PATH}>{texts.invitations.see}</Link>}
      {creating && <NewFamilyDialog onClose={() => setCreating(false)} />}
    </div>
  );
}
