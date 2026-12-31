import { texts } from "../../shared/i18n/es";
import { formatMoney } from "../movements/money";
import movementStyles from "../movements/movements.module.css";
import { monthLabel } from "../movements/rules";
import styles from "./reports.module.css";
import type { trend } from "./rules";

const t = texts.reports;

type Props = {
  points?: ReturnType<typeof trend>;
  currency: string;
  months: number;
  failed: boolean;
  onMonths: (months: number) => void;
  onRetry: () => void;
};

/** Barras mes a mes; cada una lleva su mes y su valor escritos. */
export function Chart({ points, currency, months, failed, onMonths, onRetry }: Props) {
  const max = Math.max(1, ...(points ?? []).map(({ amount }) => amount ?? 0));
  return (
    <section className={styles.chart}>
      <h2>{t.chart}</h2>
      <div className={styles.choices}>
        {[6, 12].map((count) => (
          <button
            key={count}
            type="button"
            className={movementStyles.action}
            aria-pressed={months === count}
            onClick={() => onMonths(count)}
          >
            {t.months(count)}
          </button>
        ))}
      </div>
      {points ? (
        <ol aria-label={t.chart} className={styles.bars}>
          {points.map(({ month, amount, partial }) => (
            <li key={month}>
              <span className={styles.month}>{monthLabel(month)}</span>
              <span className={styles.track} aria-hidden="true">
                <span style={{ width: `${((amount ?? 0) / max) * 100}%` }} />
              </span>
              <span>
                {amount === undefined ? t.otherCurrency : formatMoney(amount, currency)}
                {partial && ` · ${t.partial}`}
              </span>
            </li>
          ))}
        </ol>
      ) : failed ? (
        <div role="alert">
          <p>{t.chartError}</p>
          <button type="button" className={movementStyles.action} onClick={onRetry}>
            {texts.auth.retry}
          </button>
        </div>
      ) : (
        <p role="status">{t.loading}</p>
      )}
    </section>
  );
}
