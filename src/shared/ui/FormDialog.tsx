import { type FormEvent, type ReactNode, useId, useLayoutEffect, useRef, useState } from "react";
import { texts } from "../i18n/es";
import { useBackHandler } from "./back";
import styles from "./FormDialog.module.css";

const t = texts.profile;

type Props = {
  title: string;
  /** Hay cambios sin guardar: salir pide confirmación. */
  dirty: boolean;
  busy: boolean;
  error?: string;
  /** «Guardar» si no se indica; `null` si solo se puede cerrar. */
  submitLabel?: string | null;
  cancelLabel?: string;
  /** Falta algo para poder enviar; tampoco se envía con Enter. */
  submitDisabled?: boolean;
  /** Id del texto que explica por qué no se puede enviar. */
  submitDescribedBy?: string;
  busyLabel?: string;
  /** Enviar destruye datos. */
  danger?: boolean;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
  /** Algo para mirar mientras se rellena: al lado y, si no cabe, encima. */
  aside?: ReactNode;
};

/** Formulario modal. Escape, «Cancelar» y atrás lo cierran. */
export function FormDialog(props: Props) {
  const { title, dirty, busy, error, onSubmit, onClose, children, aside } = props;
  const { submitLabel = t.save, cancelLabel = texts.auth.cancel } = props;
  const { submitDisabled = false, submitDescribedBy, busyLabel = t.saving, danger } = props;
  const ref = useRef<HTMLDialogElement>(null);
  const [discarding, setDiscarding] = useState(false);
  // puede haber un diálogo sobre otro
  const titleId = useId();

  // antes de quitarlo del documento, para que close() devuelva el foco
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function leave() {
    if (busy) return;
    if (dirty) setDiscarding(true);
    else onClose();
  }

  useBackHandler(leave);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!busy && !submitDisabled) onSubmit();
  }

  return (
    <dialog
      ref={ref}
      className={aside ? `${styles.dialog} ${styles.wide}` : styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (discarding) setDiscarding(false);
        else leave();
      }}
    >
      <h2 id={titleId}>{discarding ? t.discardTitle : title}</h2>
      {discarding && (
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={() => setDiscarding(false)}>
            {t.keepEditing}
          </button>
          <button type="button" className={styles.primary} onClick={onClose}>
            {t.discard}
          </button>
        </div>
      )}
      {aside && (
        <div className={styles.aside} hidden={discarding}>
          {aside}
        </div>
      )}
      {/* oculto y no desmontado, para conservar lo escrito */}
      <form noValidate hidden={discarding} onSubmit={submit}>
        {children}
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} disabled={busy} onClick={leave}>
            {cancelLabel}
          </button>
          {submitLabel !== null && (
            <button
              type="submit"
              className={danger ? `${styles.primary} ${styles.danger}` : styles.primary}
              disabled={busy || submitDisabled}
              aria-describedby={submitDescribedBy}
            >
              {busy ? busyLabel : submitLabel}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
