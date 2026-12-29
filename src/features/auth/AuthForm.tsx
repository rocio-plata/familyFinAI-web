import { type FormEvent, type MouseEvent, useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { texts } from "../../shared/i18n/es";
import { ApiError } from "./api";
import styles from "./auth.module.css";
import type { FieldName, Validators, Values } from "./validation";

const EMPTY: Values = { displayName: "", email: "", password: "", repeatPassword: "" };

const FIELDS: Record<FieldName, { label: string; type: string; autoComplete: string }> = {
  displayName: { label: texts.auth.displayName, type: "text", autoComplete: "name" },
  email: { label: texts.auth.email, type: "email", autoComplete: "username" },
  password: { label: texts.auth.password, type: "password", autoComplete: "current-password" },
  repeatPassword: {
    label: texts.auth.repeatPassword,
    type: "password",
    autoComplete: "new-password",
  },
};

// Sin esto, el clic quita el foco, aparece un error, el botón se desplaza y el clic se pierde.
const keepFocus = (event: MouseEvent) => event.preventDefault();

function failureMessage(error: unknown) {
  const errors = texts.auth.errors;
  if (error instanceof ApiError) {
    if (error.code === "IDENTITY.INVALID_CREDENTIALS") return { text: errors.credentials };
    if (error.code === "IDENTITY.EMAIL_ALREADY_REGISTERED") return { text: errors.emailTaken };
    if (error.code === "HTTP.TOO_MANY_REQUESTS") return { text: errors.tooMany };
    if (error.code === "IDENTITY.WEAK_PASSWORD") return { text: errors.passwordCommon };
    if (error.kind === "network") return { text: errors.offline, retry: true };
  }
  return { text: errors.generic, retry: true };
}

type AuthFormProps = {
  title: string;
  submitLabel: string;
  busyLabel: string;
  rules: Validators;
  /** La contraseña de una cuenta nueva no debe autocompletarse con una guardada. */
  newPassword?: boolean;
  notice?: string;
  other: { question: string; link: string; to: string };
  onSubmit: (values: Values, remember: boolean, onSlow: () => void) => Promise<void>;
};

export function AuthForm(props: AuthFormProps) {
  const { title, submitLabel, busyLabel, rules, newPassword, notice, other, onSubmit } = props;
  const [values, setValues] = useState(EMPTY);
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [remember, setRemember] = useState(true);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [failure, setFailure] = useState<{ text: string; retry?: boolean }>();
  const inFlight = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const location = useLocation();
  const id = useId();

  useEffect(() => {
    document.title = `${title} · ${texts.appName}`;
  }, [title]);

  const names = Object.keys(rules) as FieldName[];

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current) return;

    setTouched(Object.fromEntries(names.map((name) => [name, true])));
    const invalid = names.find((name) => rules[name]?.(values));
    if (invalid) {
      formRef.current?.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      return;
    }

    inFlight.current = true;
    setBusy(true);
    setFailure(undefined);
    try {
      await onSubmit(
        { ...values, email: values.email.trim(), displayName: values.displayName.trim() },
        remember,
        () => setSlow(true),
      );
    } catch (error) {
      setFailure(failureMessage(error));
    } finally {
      inFlight.current = false;
      setBusy(false);
      setSlow(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <p className={styles.brand}>{texts.appName}</p>
        <h1>{title}</h1>
        {notice && !failure && (
          <p className={styles.notice} role="status">
            {notice}
          </p>
        )}
        <form ref={formRef} onSubmit={submit} noValidate>
          <fieldset disabled={busy} className={styles.fields}>
            {names.map((name) => {
              const field = FIELDS[name];
              const secret = field.type === "password";
              const error = touched[name] ? rules[name]?.(values) : undefined;
              const errorId = `${id}-${name}-error`;
              return (
                <div key={name} className={styles.field}>
                  <label htmlFor={`${id}-${name}`}>{field.label}</label>
                  <div className={styles.control}>
                    <input
                      id={`${id}-${name}`}
                      name={name}
                      type={secret && visible ? "text" : field.type}
                      autoComplete={secret && newPassword ? "new-password" : field.autoComplete}
                      value={values[name]}
                      aria-invalid={!!error}
                      aria-describedby={error ? errorId : undefined}
                      onChange={(event) => setValues({ ...values, [name]: event.target.value })}
                      onBlur={() => setTouched((current) => ({ ...current, [name]: true }))}
                    />
                    {secret && (
                      <button
                        type="button"
                        className={styles.reveal}
                        aria-pressed={visible}
                        aria-label={`${texts.auth.show} ${field.label.toLowerCase()}`}
                        onMouseDown={keepFocus}
                        onClick={() => setVisible(!visible)}
                      >
                        {visible ? texts.auth.hide : texts.auth.show}
                      </button>
                    )}
                  </div>
                  {error && (
                    <p id={errorId} className={styles.error}>
                      {error}
                    </p>
                  )}
                </div>
              );
            })}
            <label className={styles.remember} onMouseDown={keepFocus}>
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
              />
              {texts.auth.remember}
            </label>
            {failure && (
              <div role="alert" className={styles.error}>
                <p>{failure.text}</p>
                {failure.retry && (
                  <button type="submit" className={styles.reveal}>
                    {texts.auth.retry}
                  </button>
                )}
              </div>
            )}
            <button type="submit" className={styles.primary} onMouseDown={keepFocus}>
              {busy ? busyLabel : submitLabel}
            </button>
          </fieldset>
          {slow && <p role="status">{texts.auth.slow}</p>}
        </form>
        <p className={styles.other}>
          {other.question} {/* conserva la sección pedida al cambiar de formulario */}
          <Link to={other.to} state={location.state} onMouseDown={keepFocus}>
            {other.link}
          </Link>
        </p>
      </div>
    </main>
  );
}
