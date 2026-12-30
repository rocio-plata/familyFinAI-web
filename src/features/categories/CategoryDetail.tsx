import { Link } from "react-router";
import { texts } from "../../shared/i18n/es";
import { CategoryIcon } from "./CategoryIcon";
import styles from "./categories.module.css";
import { CATEGORY_COLORS } from "./colors";
import { iconLabels } from "./icons";
import { type Category, inDisplayOrder, shortMonth } from "./rules";

const t = texts.categories;

type Props = {
  category: Category;
  color: string;
  back: string;
  /** Ausente si no se puede editar. */
  onEdit?: () => void;
};

export function CategoryDetail({ category, color, back, onEdit }: Props) {
  const archived = category.status === "DEPRECATED";
  // primero las activas y después las archivadas, cada grupo en su orden
  const tags = inDisplayOrder(category.tags).sort(
    (a, b) => Number(a.status === "DEPRECATED") - Number(b.status === "DEPRECATED"),
  );

  return (
    <section className={styles.detail} aria-label={t.detailLabel}>
      <Link to={back} className={styles.back}>
        {t.back}
      </Link>
      <div className={styles.heading}>
        <CategoryIcon icon={category.icon} color={color} />
        <h2>{category.name}</h2>
      </div>
      {onEdit && (
        <button
          type="button"
          className={styles.action}
          onClick={(event) => {
            // Safari no enfoca al pulsar, y el diálogo devuelve el foco a quien lo tenía
            event.currentTarget.focus();
            onEdit();
          }}
        >
          {t.edit}
        </button>
      )}
      <dl>
        <dt>{t.type}</dt>
        <dd>{t.types[category.type]}</dd>
        <dt>{t.icon}</dt>
        <dd>{iconLabels[category.icon ?? ""] ?? t.genericIcon}</dd>
        <dt>{t.color}</dt>
        <dd>{CATEGORY_COLORS.find(({ key }) => key === category.color)?.label ?? t.autoColor}</dd>
        {archived && (
          <>
            <dt>{t.status}</dt>
            <dd>{archivedLabel(category)}</dd>
          </>
        )}
      </dl>
      <h3>{t.tags}</h3>
      {tags.length === 0 ? (
        <p>{t.noTags}</p>
      ) : (
        <ul className={styles.tags}>
          {tags.map((tag) => (
            <li key={tag.id} className={tag.status === "DEPRECATED" ? styles.muted : undefined}>
              <span>{tag.name}</span>
              {tag.status === "DEPRECATED" && <small>{t.tagArchived}</small>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export const archivedLabel = ({ deprecatedAt }: Category) =>
  deprecatedAt ? t.archivedOn(shortMonth(deprecatedAt)) : t.archived;
