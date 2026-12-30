import { useContext, useState } from "react";
import { texts } from "../../shared/i18n/es";
import { SubtitleContext } from "../../shared/ui/SubtitleContext";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { PaymentMethodFormDialog } from "./PaymentMethodFormDialog";
import styles from "./paymentMethods.module.css";
import type { PaymentMethod } from "./types";

const t = texts.paymentMethods;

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
  const { data, failed, reload, update } = useResource<PaymentMethod[]>(
    `/api/families/${familyId}/payment-methods?includeDeprecated=true`,
  );
  // "new" es un alta; un medio, su renombrado
  const [form, setForm] = useState<PaymentMethod | "new">();
  const [notice, setNotice] = useState<string>();

  const openForm = (button: HTMLButtonElement, next: PaymentMethod | "new") => {
    // Safari no enfoca al pulsar, y el diálogo devuelve el foco a quien lo tenía
    button.focus();
    setNotice(undefined);
    setForm(next);
  };

  const saved = (method: PaymentMethod) => {
    setForm(undefined);
    update((list) =>
      list.some(({ id }) => id === method.id)
        ? list.map((item) => (item.id === method.id ? method : item))
        : [...list, method],
    );
    reload();
  };

  const gone = () => {
    setForm(undefined);
    setNotice(t.gone);
    reload();
  };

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
          {method.status === "DEPRECATED" ? (
            <small>{t.archived}</small>
          ) : (
            <button
              type="button"
              className={styles.rowAction}
              aria-label={t.renameMethod(method.name)}
              onClick={(event) => openForm(event.currentTarget, method)}
            >
              {t.rename}
            </button>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <div className={styles.page}>
      {notice && <p role="status">{notice}</p>}
      <div className={styles.toolbar}>
        <button
          type="button"
          className={styles.action}
          onClick={(event) => openForm(event.currentTarget, "new")}
        >
          {t.create}
        </button>
      </div>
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
      {form && (
        <PaymentMethodFormDialog
          familyId={familyId}
          method={form === "new" ? undefined : form}
          onClose={() => setForm(undefined)}
          onSaved={saved}
          onGone={gone}
        />
      )}
    </div>
  );
}
