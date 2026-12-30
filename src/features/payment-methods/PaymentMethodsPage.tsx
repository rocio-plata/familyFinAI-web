import { useContext } from "react";
import { texts } from "../../shared/i18n/es";
import { SubtitleContext } from "../../shared/ui/SubtitleContext";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import styles from "./paymentMethods.module.css";

const t = texts.paymentMethods;

export type PaymentMethod = { id: string; name: string; status: "ACTIVE" | "DEPRECATED" };

export function PaymentMethodsPage() {
  const { active } = useFamilies();
  const subtitle = useContext(SubtitleContext);

  return (
    <>
      <h1>{texts.sections.paymentMethods}</h1>
      {subtitle && <p>{subtitle}</p>}
      {/* al cambiar de familia no se conservan sus datos */}
      {active && <PaymentMethods key={active.familyId} familyId={active.familyId} />}
    </>
  );
}

function PaymentMethods({ familyId }: { familyId: string }) {
  const { data, failed, reload } = useResource<PaymentMethod[]>(
    `/api/families/${familyId}/payment-methods?includeDeprecated=true`,
  );

  if (!data) {
    return failed ? (
      <div role="alert">
        <p>{t.loadError}</p>
        <button type="button" className={styles.action} onClick={reload}>
          {texts.auth.retry}
        </button>
      </div>
    ) : (
      <p role="status">{t.loading}</p>
    );
  }

  // el orden es el del backend, como en la app
  const active = data.filter(({ status }) => status === "ACTIVE");
  const archived = data.filter(({ status }) => status === "DEPRECATED");

  const rows = (methods: PaymentMethod[], label: string) => (
    <ul className={styles.list} aria-label={label}>
      {methods.map((method) => (
        <li key={method.id} className={styles.row}>
          <span className={styles.name}>{method.name}</span>
          {method.status === "DEPRECATED" && <small>{t.archived}</small>}
        </li>
      ))}
    </ul>
  );

  return (
    <div className={styles.page}>
      {data.length === 0 && <p>{t.empty}</p>}
      {active.length > 0 && rows(active, t.listLabel)}
      {archived.length > 0 && (
        <details className={styles.archived}>
          <summary>
            {t.archivedTitle} ({archived.length})
          </summary>
          {rows(archived, t.archivedTitle)}
        </details>
      )}
    </div>
  );
}
