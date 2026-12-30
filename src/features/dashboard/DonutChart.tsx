import styles from "./dashboard.module.css";

export type Segment = { key: string; color: string; share: number };

const RADIUS = 42;
const LENGTH = 2 * Math.PI * RADIUS;

/** El anillo del tipo activo; el detalle se da en `label` para quien no lo ve. */
export function DonutChart({ segments, label }: { segments: Segment[]; label: string }) {
  let start = 0;
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={label} className={styles.donut}>
      <circle cx="50" cy="50" r={RADIUS} className={styles.track} />
      {segments.map(({ key, color, share }) => {
        const offset = start;
        start += share;
        return (
          <circle
            key={key}
            cx="50"
            cy="50"
            r={RADIUS}
            stroke={`var(--category-${color})`}
            strokeDasharray={`${share * LENGTH} ${LENGTH}`}
            strokeDashoffset={-offset * LENGTH}
          />
        );
      })}
    </svg>
  );
}
