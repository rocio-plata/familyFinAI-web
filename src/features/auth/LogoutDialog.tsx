import { useLayoutEffect, useRef, useState } from "react";
import { texts } from "../../shared/i18n/es";
import styles from "./auth.module.css";

type Props = {
  onCancel: () => void;
  /** Devuelve el mensaje de error si la sesión no se pudo cerrar. */
  onConfirm: () => Promise<string | undefined>;
};

export function LogoutDialog({ onCancel, onConfirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  // antes de quitarlo del documento, para que close() devuelva el foco
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function confirm() {
    setBusy(true);
    setError(undefined);
    const failure = await onConfirm();
    setError(failure);
    setBusy(false);
  }

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="logout-title"
      aria-describedby="logout-detail"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <h2 id="logout-title">{texts.auth.logoutTitle}</h2>
      <p id="logout-detail">{texts.auth.logoutDetail}</p>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div className={styles.actions}>
        <button type="button" className={styles.reveal} disabled={busy} onClick={onCancel}>
          {texts.auth.cancel}
        </button>
        <button type="button" className={styles.primary} disabled={busy} onClick={confirm}>
          {busy ? texts.auth.logoutBusy : texts.auth.logout}
        </button>
      </div>
    </dialog>
  );
}
