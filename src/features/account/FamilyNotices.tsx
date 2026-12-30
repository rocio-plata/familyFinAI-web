import { texts } from "../../shared/i18n/es";
import styles from "./account.module.css";
import { useFamilies } from "./FamiliesContext";

const t = texts.header;

/** Avisos sobre las familias, encima del contenido de la sección. */
export function FamilyNotices() {
  const { families, active, failed, lost, reload, dismissLost } = useFamilies();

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
  if (lost) {
    return (
      <div role="status" className={styles.notice}>
        <p>{active ? `${t.familyGone} ${t.nowViewing(active.name)}` : t.familyGone}</p>
        <button type="button" className={styles.action} onClick={dismissLost}>
          {t.dismiss}
        </button>
      </div>
    );
  }
  if (families?.length === 0) return <p className={styles.notice}>{t.noFamiliesDetail}</p>;
  return null;
}
