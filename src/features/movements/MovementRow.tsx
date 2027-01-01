import { Link, type To } from "react-router";
import { texts } from "../../shared/i18n/es";
import { CategoryIcon } from "../categories/CategoryIcon";
import { type Category, colorOf } from "../categories/rules";
import { formatSigned } from "./money";
import styles from "./movements.module.css";
import { counterpartName, type Movement } from "./rules";

const t = texts.movements;

type Props = {
  movement: Movement;
  /** Todas, en su orden: de ahí sale el color. */
  categories: Category[];
  recordedBy?: string;
  to: To;
  current: boolean;
  onClick?: () => void;
};

/** La fila de «Movimientos», que también usa «Reportes». */
export function MovementRow(props: Props) {
  const { movement, categories, recordedBy, to, current, onClick } = props;
  const category = categories.find(({ id }) => id === movement.categoryId);
  const tag = category?.tags.find(({ id }) => id === movement.tagId);
  const detail = [category?.name ?? t.noCategory, tag?.name].filter(Boolean).join(" · ");

  return (
    <li>
      <Link
        to={to}
        className={styles.row}
        aria-current={current ? "page" : undefined}
        onClick={onClick}
      >
        <CategoryIcon
          icon={category?.icon}
          color={category ? colorOf(category, categories) : "graphite"}
        />
        <span className={styles.text}>
          <strong>{movement.title}</strong>
          {movement.transfer && (
            <small>
              {movement.transfer.direction === "OUT"
                ? t.transfer.to(counterpartName(movement.transfer))
                : t.transfer.fromFamily(counterpartName(movement.transfer))}
            </small>
          )}
          <small>{detail}</small>
          <small>{recordedBy}</small>
        </span>
        <span className={movement.type === "INCOME" ? styles.income : styles.expense}>
          {formatSigned(movement.amount.amount, movement.amount.currency, movement.type)}
        </span>
      </Link>
    </li>
  );
}
