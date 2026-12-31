import { texts } from "../../shared/i18n/es";
import { formatMoney } from "../movements/money";
import styles from "./reports.module.css";
import type { Comparison } from "./rules";

const t = texts.reports;

const decimal = new Intl.NumberFormat("es", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export const signedMoney = (amount: number, currency: string) =>
  `${amount < 0 ? "-" : amount > 0 ? "+" : ""}${formatMoney(Math.abs(amount), currency)}`;

/** La variación dicha con palabras; el color solo la acompaña. */
export function Variation({ of }: { of: Comparison }) {
  const { percent, difference, outcome } = of;
  const text =
    percent === undefined
      ? difference === 0
        ? t.same
        : t.noneBefore
      : percent === 0
        ? t.same
        : (percent > 0 ? t.up : t.down)(decimal.format(Math.abs(percent)));
  return <span className={styles[outcome]}>{text}</span>;
}
