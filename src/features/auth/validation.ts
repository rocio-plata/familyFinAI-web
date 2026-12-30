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

export function emailError(value: string) {
  if (!value.trim()) return errors.emailRequired;
  return EMAIL.test(value.trim()) ? undefined : errors.emailInvalid;
}

const email = (values: Values) => emailError(values.email);

export function displayNameError(value: string) {
  const name = value.trim();
  if (!name) return errors.nameRequired;
  return name.length > 60 ? errors.nameLong : undefined;
}

function passwordError(password: string) {
  return password.length >= 8 ? undefined : errors.passwordShort;
}

function repeatError(password: string, repeated: string) {
  return repeated && repeated === password ? undefined : errors.repeatMismatch;
}

type PasswordChange = { current: string; next: string; repeat: string };

export const passwordRules = {
  current: ({ current }: PasswordChange) => (current ? undefined : errors.passwordRequired),
  next: ({ next }: PasswordChange) => passwordError(next),
  repeat: ({ next, repeat }: PasswordChange) => repeatError(next, repeat),
};

// El orden es el de los campos: decide cuál recibe el foco.
export const loginRules: Validators = {
  email,
  // al entrar no se revela la regla de longitud
  password: ({ password }) => (password ? undefined : errors.passwordRequired),
};

export const registerRules: Validators = {
  displayName: ({ displayName }) => displayNameError(displayName),
  email,
  password: ({ password }) => passwordError(password),
  repeatPassword: ({ password, repeatPassword }) => repeatError(password, repeatPassword),
};
