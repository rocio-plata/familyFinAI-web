import { useId, useState } from "react";
import { errorCode, problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { useResource } from "../account/useResource";
import { useSession } from "../auth/SessionContext";
import type { PaymentMethod } from "../payment-methods/types";
import styles from "./family.module.css";

const t = texts.family;

type Default = { paymentMethodId: string | null; paymentMethod?: PaymentMethod | null };

/** El propio: el backend no deja ver ni cambiar el de otros. Se guarda al elegirlo. */
export function DefaultMethodSection({ familyId }: { familyId: string }) {
  const { session } = useSession();
  const path = `/api/families/${familyId}/me/default-payment-method`;
  const current = useResource<Default>(path);
  const methods = useResource<PaymentMethod[]>(
    `/api/families/${familyId}/payment-methods?includeDeprecated=true`,
  );
  const [saving, setSaving] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [error, setError] = useState<string>();
  const id = useId();

  const reload = () => {
    current.reload();
    methods.reload();
  };

  async function choose(method: PaymentMethod) {
    if (saving) return;
    setSaving(method.id);
    setNotice(undefined);
    setError(undefined);
    try {
      await session.request(path, { method: "PUT", body: { paymentMethodId: method.id } });
      current.update(() => ({ paymentMethodId: method.id, paymentMethod: method }));
      setNotice(t.defaultChanged(method.name));
    } catch (failure) {
      const code = errorCode(failure);
      if (/\.PAYMENT_METHOD_NOT_(FOUND|ACTIVE)$/.test(code)) {
        setError(t.methodGone);
        reload();
      } else setError(problemText(failure));
    }
    setSaving(undefined);
  }

  const active = methods.data?.filter(({ status }) => status === "ACTIVE") ?? [];
  const chosen = current.data?.paymentMethod;
  const listed = active.some((method) => method.id === chosen?.id);

  const content = () => {
    if (!current.data || !methods.data) {
      return current.failed || methods.failed ? (
        <div role="alert">
          <p>{t.defaultError}</p>
          <button type="button" className={styles.action} onClick={reload}>
            {texts.auth.retry}
          </button>
        </div>
      ) : (
        <p role="status">{t.defaultLoading}</p>
      );
    }
    if (!active.length) return <p>{t.noMethods}</p>;
    return (
      <div className={styles.field}>
        <select
          aria-labelledby={id}
          // no se deshabilita al guardar para no perder el foco
          aria-busy={!!saving}
          value={saving ?? current.data.paymentMethodId ?? ""}
          onChange={(event) => {
            const method = active.find((one) => one.id === event.target.value);
            if (method) choose(method);
          }}
        >
          {!listed && (
            <option value={chosen?.id ?? ""} disabled>
              {chosen ? t.unavailable(chosen.name) : t.noDefault}
            </option>
          )}
          {active.map((method) => (
            <option key={method.id} value={method.id}>
              {method.name}
            </option>
          ))}
        </select>
      </div>
    );
  };

  return (
    <>
      <h2 id={id}>{t.defaultMethod}</h2>
      <p>{t.defaultMethodHint}</p>
      {content()}
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
