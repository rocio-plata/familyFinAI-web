import { useState } from "react";
import { texts } from "../../shared/i18n/es";
import { useFamilies } from "../account/FamiliesContext";
import { type Draft, MovementFormDialog } from "./MovementFormDialog";
import styles from "./movements.module.css";
import { TransferFormDialog } from "./TransferFormDialog";

const t = texts.movements.form;

type Props = {
  familyId: string;
  currency: string;
  onSaved: (occurredOn: string, transfer: boolean) => void;
  /** Un fallo pudo dejarlo guardado: hay que volver a pedir la lista. */
  onStale: () => void;
  /** Se abre ya, sin su botón, con ese tipo y categoría. */
  initial?: { type: "EXPENSE" | "INCOME"; categoryId: string };
  onClose?: () => void;
};

/** El botón y su formulario, en «Movimientos» y en «Inicio». */
export function NewMovement(props: Props) {
  const [open, setOpen] = useState<"movement" | "transfer" | undefined>(
    props.initial ? "movement" : undefined,
  );
  // lo escrito viaja de un formulario al otro al cambiar de tipo
  const [draft, setDraft] = useState<Draft>();
  const { families = [] } = useFamilies();
  const close = () => {
    setOpen(undefined);
    props.onClose?.();
  };
  const saved = (occurredOn: string) => {
    close();
    props.onSaved(occurredOn, open === "transfer");
  };

  return (
    <div>
      {!props.initial && (
        <button
          type="button"
          className={styles.create}
          onClick={(event) => {
            // Safari no enfoca al pulsar, y el diálogo devuelve el foco a quien lo tenía
            event.currentTarget.focus();
            setDraft(undefined);
            setOpen("movement");
          }}
        >
          {t.create}
        </button>
      )}
      {open === "movement" && (
        <MovementFormDialog
          {...props}
          draft={draft}
          onTransfer={
            families.length > 1
              ? (next) => {
                  setDraft(next);
                  setOpen("transfer");
                }
              : undefined
          }
          onClose={close}
          onSaved={saved}
        />
      )}
      {open === "transfer" && draft && (
        <TransferFormDialog
          familyId={props.familyId}
          currency={props.currency}
          draft={draft}
          onType={(type, next) => {
            setDraft({ ...next, type });
            setOpen("movement");
          }}
          onClose={close}
          onSaved={saved}
          onStale={props.onStale}
        />
      )}
    </div>
  );
}
