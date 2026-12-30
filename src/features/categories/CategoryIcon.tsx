import styles from "./categories.module.css";
import { categoryIcons } from "./icons";

/** Decorativo: el nombre del icono y del color se dan como texto en el detalle. */
export function CategoryIcon({ icon, color }: { icon?: string | null; color: string }) {
  return (
    <span className={styles.badge} style={{ color: `var(--category-${color})` }} aria-hidden="true">
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="currentColor"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG fijo de la librería de iconos, nunca datos.
        dangerouslySetInnerHTML={{
          __html: categoryIcons[icon ?? ""] ?? categoryIcons.category ?? "",
        }}
      />
    </span>
  );
}
