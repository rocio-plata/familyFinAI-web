import { type RefObject, useContext, useEffect, useRef, useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { SubtitleContext } from "../../shared/ui/SubtitleContext";
import { useFamilies } from "../account/FamiliesContext";
import { useResource } from "../account/useResource";
import { useSession } from "../auth/SessionContext";
import { type Action, PaymentMethodActionDialog } from "./PaymentMethodActionDialog";
import { PaymentMethodFormDialog } from "./PaymentMethodFormDialog";
import styles from "./paymentMethods.module.css";
import type { PaymentMethod } from "./types";

const t = texts.paymentMethods;

export function PaymentMethodsPage() {
  const { active } = useFamilies();
  const subtitle = useContext(SubtitleContext);
  const title = useRef<HTMLHeadingElement>(null);

  return (
    <>
      <h1 ref={title} tabIndex={-1}>
        {texts.sections.paymentMethods}
      </h1>
      {subtitle && <p>{subtitle}</p>}
      {/* al cambiar de familia no se conservan sus datos */}
      {active && <PaymentMethods key={active.familyId} familyId={active.familyId} title={title} />}
    </>
  );
}

type Props = { familyId: string; title: RefObject<HTMLHeadingElement | null> };

function PaymentMethods({ familyId, title }: Props) {
  const { session } = useSession();
  const { data, failed, reload, update } = useResource<PaymentMethod[]>(
    `/api/families/${familyId}/payment-methods?includeDeprecated=true`,
  );
  // "new" es un alta; un medio, su renombrado
  const [form, setForm] = useState<PaymentMethod | "new">();
  const [notice, setNotice] = useState<string>();

  const [pending, setPending] = useState<{ method: PaymentMethod; action: Action }>();
  const [reactivating, setReactivating] = useState(false);
  const [error, setError] = useState<string>();
  // cuántos botones pulsados han desaparecido: el foco pasa entonces al título
  const [removed, setRemoved] = useState(0);

  useEffect(() => {
    if (removed) title.current?.focus();
  }, [removed, title]);

  const openForm = (button: HTMLButtonElement, next: PaymentMethod | "new") => {
    // Safari no enfoca al pulsar, y el diálogo devuelve el foco a quien lo tenía
    button.focus();
    setNotice(undefined);
    setError(undefined);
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
    setPending(undefined);
    setNotice(t.gone);
    setRemoved((count) => count + 1);
    reload();
  };

  const openAction = (button: HTMLButtonElement, method: PaymentMethod, action: Action) => {
    button.focus();
    setNotice(undefined);
    setError(undefined);
    setPending({ method, action });
  };

  // archivar o reactivar no mueve el medio: conserva su lugar en el orden
  const changeStatus = (id: string, status: PaymentMethod["status"]) => {
    update((list) => list.map((item) => (item.id === id ? { ...item, status } : item)));
    setRemoved((count) => count + 1);
    reload();
  };

  const done = (method: PaymentMethod, action: Action) => {
    setPending(undefined);
    if (action === "archive") return changeStatus(method.id, "DEPRECATED");
    update((list) => list.filter(({ id }) => id !== method.id));
    setRemoved((count) => count + 1);
    reload();
  };

  const reactivate = async (method: PaymentMethod) => {
    setReactivating(true);
    setNotice(undefined);
    setError(undefined);
    try {
      await session.request(`/api/families/${familyId}/payment-methods/${method.id}/reactivate`, {
        method: "POST",
      });
      changeStatus(method.id, "ACTIVE");
      setNotice(t.reactivated);
    } catch (failure) {
      if (errorCode(failure).endsWith(".PAYMENT_METHOD_NOT_FOUND")) gone();
      else setError(problemText(failure));
    } finally {
      setReactivating(false);
    }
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

  const button = (label: string, name: string, onClick: (target: HTMLButtonElement) => void) => (
    <button
      type="button"
      className={styles.rowAction}
      aria-label={name}
      disabled={reactivating}
      onClick={(event) => onClick(event.currentTarget)}
    >
      {label}
    </button>
  );

  const rows = (methods: PaymentMethod[], label: string) => (
    <ul className={styles.list} aria-label={label}>
      {methods.map((method) => (
        <li key={method.id} className={styles.row}>
          <span className={styles.name}>{method.name}</span>
          {method.status === "DEPRECATED" && <small>{t.archived}</small>}
          <div className={styles.rowActions}>
            {method.status === "DEPRECATED" ? (
              button(t.reactivate, t.reactivateMethod(method.name), () => reactivate(method))
            ) : (
              <>
                {button(t.rename, t.renameMethod(method.name), (target) =>
                  openForm(target, method),
                )}
                {button(t.archive, t.archiveMethod(method.name), (target) =>
                  openAction(target, method, "archive"),
                )}
              </>
            )}
            {button(t.delete, t.deleteMethod(method.name), (target) =>
              openAction(target, method, "delete"),
            )}
          </div>
        </li>
      ))}
    </ul>
  );

  return (
    <div className={styles.page}>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      <div className={styles.toolbar}>
        <button
          type="button"
          className={styles.action}
          disabled={reactivating}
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
      {pending && (
        <PaymentMethodActionDialog
          familyId={familyId}
          method={pending.method}
          action={pending.action}
          onClose={() => setPending(undefined)}
          onDone={(action) => done(pending.method, action)}
          onGone={gone}
        />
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
