import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useBlocker } from "react-router";
import { texts } from "../i18n/es";
import styles from "./FormDialog.module.css";

const t = texts.profile;

type Props = {
  title: string;
  /** Hay cambios sin guardar: salir pide confirmación. */
  dirty: boolean;
  busy: boolean;
  error?: string;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
};

/** Formulario modal. Escape, «Cancelar» y atrás lo cierran. */
export function FormDialog({ title, dirty, busy, error, onSubmit, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [discarding, setDiscarding] = useState(false);
  const blocker = useBlocker(({ historyAction }) => historyAction === "POP");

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

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    blocker.reset();
    leave();
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!busy) onSubmit();
  }

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="form-title"
      onCancel={(event) => {
        event.preventDefault();
        if (discarding) setDiscarding(false);
        else leave();
      }}
    >
      <h2 id="form-title">{discarding ? t.discardTitle : title}</h2>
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
            {texts.auth.cancel}
          </button>
          <button type="submit" className={styles.primary} disabled={busy}>
            {busy ? t.saving : t.save}
          </button>
        </div>
      </form>
    </dialog>
  );
}
