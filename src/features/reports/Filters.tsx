import { texts } from "../../shared/i18n/es";
import movementStyles from "../movements/movements.module.css";
import styles from "./reports.module.css";
import { type Filters, type filterOptions, NO_FILTERS, type Option } from "./rules";

const t = texts.reports;

// cómo se llama cada filtro en la dirección
export const PARAMS = { categories: "categoria", tags: "etiqueta", methods: "medio" } as const;

const NONE_NAMES = { categories: "", tags: t.noTag, methods: t.noMethod };

type Props = {
  filters: Filters;
  options: ReturnType<typeof filterOptions>;
  onChange: (next: Filters) => void;
};

const KINDS = ["categories", "tags", "methods"] as const;

/** Las casillas de cada filtro y, encima, lo que está activo. */
export function FilterPanel({ filters, options, onChange }: Props) {
  const nameOf = (kind: keyof Filters, option: Option) => {
    const name = option.name ?? NONE_NAMES[kind];
    return option.categoryName ? `${name} · ${option.categoryName}` : name;
  };
  const toggle = (kind: keyof Filters, id: string) => {
    const chosen = filters[kind];
    const next = chosen.includes(id) ? chosen.filter((one) => one !== id) : [...chosen, id];
    onChange({ ...filters, [kind]: next });
  };
  const active = KINDS.flatMap((kind) =>
    options[kind]
      .filter(({ id }) => filters[kind].includes(id))
      .map((option) => ({ kind, id: option.id, name: nameOf(kind, option) })),
  );

  return (
    <section aria-label={t.filters.title} className={styles.filters}>
      {active.length > 0 && (
        <div className={styles.active}>
          {active.map(({ kind, id, name }) => (
            <button
              key={`${kind}-${id}`}
              type="button"
              className={movementStyles.action}
              aria-label={t.removeFilter(name)}
              onClick={() => toggle(kind, id)}
            >
              {name} ×
            </button>
          ))}
          <button
            type="button"
            className={movementStyles.action}
            onClick={() => onChange(NO_FILTERS)}
          >
            {t.clear}
          </button>
        </div>
      )}
      <div className={styles.boxes}>
        {KINDS.map((kind) => (
          <fieldset key={kind} className={styles.box}>
            <legend>{t.filters[kind]}</legend>
            <div className={styles.options}>
              {options[kind].map((option) => (
                <label key={option.id}>
                  <input
                    type="checkbox"
                    checked={filters[kind].includes(option.id)}
                    onChange={() => toggle(kind, option.id)}
                  />
                  <span>
                    {nameOf(kind, option)}
                    {option.archived && <small> · {t.archived}</small>}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </section>
  );
}
