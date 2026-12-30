// Montos siempre enteros en la unidad menor, como en el backend y la app.
const formats = new Map<string, Intl.NumberFormat>();

function formatter(currency: string) {
  let format = formats.get(currency);
  if (!format) {
    format = new Intl.NumberFormat("es-CL", { style: "currency", currency });
    formats.set(currency, format);
  }
  return format;
}

const decimals = (currency: string) =>
  formatter(currency).resolvedOptions().maximumFractionDigits ?? 0;

export const formatMoney = (minor: number, currency: string) =>
  formatter(currency).format(minor / 10 ** decimals(currency));

/** Gasto con «-» e ingreso con «+», para no depender del color. */
export const formatSigned = (minor: number, currency: string, type: "EXPENSE" | "INCOME") =>
  `${type === "EXPENSE" ? "-" : "+"}${formatMoney(minor, currency)}`;

// Las reglas del campo son las de MoneyInput de la app: montos separados por + y -.
const MAX_DIGITS = 12;
const isOperator = (char: string) => char === "+" || char === "-" || char === "−";

function filterNumber(raw: string, fraction: number) {
  let integer = "";
  let rest = "";
  let separator = "";
  for (const char of raw) {
    if (char >= "0" && char <= "9") {
      if (separator) rest += char;
      else integer += char;
    } else if ((char === "," || char === ".") && fraction > 0 && !separator) separator = char;
  }
  const whole = (integer.replace(/^0+/, "") || (integer ? "0" : "")).slice(0, MAX_DIGITS);
  return separator ? `${whole}${separator}${rest.slice(0, fraction)}` : whole;
}

/** Deja solo lo escribible. No empieza por un operador y uno seguido de otro lo reemplaza. */
export function filterAmount(raw: string, currency: string) {
  const fraction = decimals(currency);
  let out = "";
  let operand = "";
  for (const char of raw) {
    if (!isOperator(char)) {
      operand += char;
      continue;
    }
    const number = filterNumber(operand, fraction);
    const operator = char === "+" ? "+" : "-";
    operand = "";
    if (/\d/.test(number)) out += number + operator;
    else if (out) out = out.slice(0, -1) + operator;
  }
  return out + filterNumber(operand, fraction);
}

/** Resultado en la unidad menor (puede ser cero o negativo); `undefined` si no hay ningún monto. */
export function evaluate(text: string, currency: string): number | "tooLarge" | undefined {
  const fraction = decimals(currency);
  let total = 0n;
  let any = false;
  for (const [, sign, number = ""] of filterAmount(text, currency).matchAll(/([+-]?)([\d.,]+)/g)) {
    const [whole = "", rest = ""] = number.split(/[.,]/);
    if (!whole && !rest) continue;
    const value = BigInt((whole || "0") + rest.padEnd(fraction, "0"));
    total += sign === "-" ? -value : value;
    any = true;
  }
  if (!any) return undefined;
  const max = 10n ** BigInt(MAX_DIGITS + fraction) - 1n;
  return total > max || total < -max ? "tooLarge" : Number(total);
}

export const isExpression = (text: string) => /.[+-]/.test(text);

/** La expresión ya calculada, con el separador que se escribió; `undefined` si hay que conservarla. */
export function resolve(text: string, currency: string) {
  if (!isExpression(text)) return undefined;
  const value = evaluate(text, currency);
  if (typeof value !== "number" || value <= 0) return undefined;
  const fraction = decimals(currency);
  if (!fraction) return String(value);
  const digits = String(value).padStart(fraction + 1, "0");
  const separator = /[.,]/.exec(text)?.[0] ?? ",";
  return `${digits.slice(0, -fraction)}${separator}${digits.slice(-fraction)}`;
}

/** El monto como texto editable del campo, sin separador de miles. */
export function amountText(minor: number, currency: string) {
  const fraction = decimals(currency);
  if (!fraction) return String(minor);
  const digits = String(minor).padStart(fraction + 1, "0");
  return `${digits.slice(0, -fraction)},${digits.slice(-fraction)}`;
}
