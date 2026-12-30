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
