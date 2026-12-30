import { Link } from "react-router";
import { texts } from "../../shared/i18n/es";
import { CategoryIcon } from "./CategoryIcon";
import styles from "./categories.module.css";
import { CATEGORY_COLORS } from "./colors";
import { iconLabels } from "./icons";
import { type Category, shortMonth } from "./rules";
import { type TagEditor, Tags } from "./Tags";

const t = texts.categories;

type Props = {
  category: Category;
  color: string;
  back: string;
  /** Ausentes si no se pueden usar: rol o estado de la categoría. */
  onEdit?: () => void;
  onArchive?: () => void;
  onReactivate?: () => void;
  onDelete?: () => void;
  busy?: boolean;
  tagEditor?: TagEditor;
};

export function CategoryDetail(props: Props) {
  const { category, color, back, onEdit, onArchive, onReactivate, onDelete, busy } = props;
  const { tagEditor } = props;
  const archived = category.status === "DEPRECATED";
  return (
    <section className={styles.detail} aria-label={t.detailLabel}>
      <Link to={back} className={styles.back}>
        {t.back}
      </Link>
      <div className={styles.heading}>
        <CategoryIcon icon={category.icon} color={color} />
        <h2>{category.name}</h2>
      </div>
      <div className={styles.actions}>
        {(
          [
            [t.edit, onEdit],
            [t.archive, onArchive],
            [t.reactivate, onReactivate],
            [t.delete, onDelete],
          ] as const
        ).map(
          ([label, onClick]) =>
            onClick && (
              <button
                key={label}
                type="button"
                className={styles.action}
                disabled={busy}
                onClick={(event) => {
                  // Safari no enfoca al pulsar, y el diálogo devuelve el foco a quien lo tenía
                  event.currentTarget.focus();
                  onClick();
                }}
              >
                {label}
              </button>
            ),
        )}
      </div>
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
      <Tags category={category} editor={tagEditor} />
    </section>
  );
}

export const archivedLabel = ({ deprecatedAt }: Category) =>
  deprecatedAt ? t.archivedOn(shortMonth(deprecatedAt)) : t.archived;
