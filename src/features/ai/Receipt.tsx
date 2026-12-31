import { useEffect, useId, useRef, useState } from "react";
import { texts } from "../../shared/i18n/es";
import movementStyles from "../movements/movements.module.css";
import styles from "./ai.module.css";
import { prepareImage } from "./prepareImage";

const t = texts.ai.receiptForm;

/** La imagen ya preparada, solo en memoria. */
export type Image = { blob: Blob; url: string };

type Props = {
  image?: Image;
  onImage: (image?: Image) => void;
  sending: boolean;
  canSend: boolean;
  onSend: () => void;
};

export function Receipt({ image, onImage, sending, canSend, onSend }: Props) {
  const [preparing, setPreparing] = useState(false);
  const [problem, setProblem] = useState(false);
  // si se elige otra mientras se prepara, manda la última
  const latest = useRef(0);
  const id = useId();

  async function take(file?: File) {
    if (!file) return;
    latest.current += 1;
    const turn = latest.current;
    setPreparing(true);
    setProblem(false);
    try {
      const blob = await prepareImage(file);
      if (turn === latest.current) onImage({ blob, url: URL.createObjectURL(blob) });
    } catch {
      if (turn === latest.current) {
        onImage(undefined);
        setProblem(true);
      }
    } finally {
      if (turn === latest.current) setPreparing(false);
    }
  }

  const paste = useRef(take);
  paste.current = take;
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const file = [...(event.clipboardData?.files ?? [])].find((one) =>
        one.type.startsWith("image/"),
      );
      // con un diálogo abierto no es para aquí; el texto se pega como siempre
      if (!file || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      void paste.current(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  return (
    <section className={styles.form} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{t.title}</h2>
      {/* arrastrar es un atajo: el campo de archivo sirve con el teclado */}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: zona de arrastre */}
      <div
        className={styles.drop}
        data-testid="receipt-drop"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void take(event.dataTransfer.files[0]);
        }}
      >
        <label htmlFor={id}>{t.choose}</label>
        <input
          id={id}
          type="file"
          accept="image/*"
          onChange={(event) => {
            void take(event.target.files?.[0]);
            // para poder elegir otra vez la misma
            event.target.value = "";
          }}
        />
        <p className={styles.hint}>{t.drop}</p>
      </div>
      <p className={styles.hint}>{t.privacy}</p>
      {preparing && <p role="status">{t.preparing}</p>}
      {problem && <p role="alert">{t.cannotOpen}</p>}
      {image && (
        <>
          <img className={styles.preview} src={image.url} alt={t.preview} />
          <div className={styles.buttons}>
            <button
              type="button"
              className={movementStyles.create}
              disabled={!canSend || preparing}
              onClick={onSend}
            >
              {sending ? texts.ai.suggesting : t.send}
            </button>
            <button
              type="button"
              className={movementStyles.action}
              disabled={sending}
              onClick={() => onImage(undefined)}
            >
              {t.remove}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
