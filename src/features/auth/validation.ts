import { texts } from "../../shared/i18n/es";

const errors = texts.auth.errors;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type Values = {
  displayName: string;
  email: string;
  password: string;
  repeatPassword: string;
};

export type FieldName = keyof Values;
export type Validators = Partial<Record<FieldName, (values: Values) => string | undefined>>;

function email({ email }: Values) {
  if (!email.trim()) return errors.emailRequired;
  return EMAIL.test(email.trim()) ? undefined : errors.emailInvalid;
}

// El orden es el de los campos: decide cuál recibe el foco.
export const loginRules: Validators = {
  email,
  // al entrar no se revela la regla de longitud
  password: ({ password }) => (password ? undefined : errors.passwordRequired),
};

export const registerRules: Validators = {
  displayName: ({ displayName }) => {
    const name = displayName.trim();
    if (!name) return errors.nameRequired;
    return name.length > 60 ? errors.nameLong : undefined;
  },
  email,
  password: ({ password }) => (password.length >= 8 ? undefined : errors.passwordShort),
  repeatPassword: ({ password, repeatPassword }) =>
    repeatPassword && repeatPassword === password ? undefined : errors.repeatMismatch,
};
