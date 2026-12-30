import { useState } from "react";
import { texts } from "../../shared/i18n/es";
import { MovementFormDialog } from "./MovementFormDialog";
import styles from "./movements.module.css";

const t = texts.movements.form;

type Props = {
  familyId: string;
  currency: string;
  onSaved: (occurredOn: string) => void;
  /** Un fallo pudo dejarlo guardado: hay que volver a pedir la lista. */
  onStale: () => void;
};

/** El botón y su formulario, en «Movimientos» y en «Inicio». */
export function NewMovement(props: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button
        type="button"
        className={styles.create}
        onClick={(event) => {
          // Safari no enfoca al pulsar, y el diálogo devuelve el foco a quien lo tenía
          event.currentTarget.focus();
          setOpen(true);
        }}
      >
        {t.create}
      </button>
      {open && (
        <MovementFormDialog
          {...props}
          onClose={() => setOpen(false)}
          onSaved={(occurredOn) => {
            setOpen(false);
            props.onSaved(occurredOn);
          }}
        />
      )}
    </div>
  );
}
