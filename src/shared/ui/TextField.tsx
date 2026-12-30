import { type InputHTMLAttributes, type MouseEvent, type Ref, useId, useState } from "react";
import { texts } from "../i18n/es";
import styles from "./FormDialog.module.css";

// sin esto, el clic quita el foco, aparece un error, el botón se desplaza y el clic se pierde
const keepFocus = (event: MouseEvent) => event.preventDefault();

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  ref?: Ref<HTMLInputElement>;
};

/** Campo con etiqueta y error. Los de contraseña se pueden mostrar. */
export function TextField({ label, error, type = "text", ...input }: Props) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const secret = type === "password";

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <div className={styles.control}>
        <input
          {...input}
          id={id}
          type={secret && visible ? "text" : type}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        {secret && (
          <button
            type="button"
            className={styles.secondary}
            aria-pressed={visible}
            aria-label={`${texts.auth.show} ${label.toLowerCase()}`}
            onMouseDown={keepFocus}
            onClick={() => setVisible(!visible)}
          >
            {visible ? texts.auth.hide : texts.auth.show}
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} className={styles.fieldError}>
          {error}
        </p>
      )}
    </div>
  );
}
