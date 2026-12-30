import { useState } from "react";
import { texts } from "../../shared/i18n/es";
import { FormDialog } from "../../shared/ui/FormDialog";
import { TextField } from "../../shared/ui/TextField";
import { ApiError } from "../auth/api";
import { useSession } from "../auth/SessionContext";
import { CategoryIcon } from "./CategoryIcon";
import styles from "./categories.module.css";
import { CATEGORY_COLORS } from "./colors";
import { iconLabels } from "./icons";
import type { Category, CategoryType } from "./rules";

const t = texts.categories;
const errors = texts.auth.errors;
const MAX_NAME = 50;

type Props = {
  familyId: string;
  /** Sin categoría es un alta. */
  category?: Category;
  initialType: CategoryType;
  onClose: () => void;
  onSaved: (saved: Category) => void;
  /** Rechazos que cierran el formulario. */
  onRejected: (reason: "role" | "gone") => void;
};

export function CategoryFormDialog(props: Props) {
  const { familyId, category, initialType, onClose, onSaved, onRejected } = props;
  const { session } = useSession();
  const initial = {
    name: category?.name ?? "",
    // una clave desconocida se deja como está mientras no se elija otra
    icon: category?.icon ?? null,
    color: category?.color ?? null,
  };
  const [type, setType] = useState(initialType);
  const [values, setValues] = useState(initial);
  const [nameError, setNameError] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const { name, icon, color } = values;
  const dirty = name !== initial.name || icon !== initial.icon || color !== initial.color;

  async function save() {
    const trimmed = name.trim();
    if (!trimmed) return setNameError(t.nameRequired);
    const changes = {
      ...(trimmed !== initial.name && { newName: trimmed }),
      ...(icon !== initial.icon && { newIcon: icon }),
      ...(color !== initial.color && { newColor: color }),
    };
    if (category && Object.keys(changes).length === 0) return onClose();

    setBusy(true);
    setError(undefined);
    const base = `/api/families/${familyId}/categories`;
    try {
      if (category) {
        await session.request(`${base}/${category.id}`, { method: "PATCH", body: changes });
        onSaved({ ...category, name: trimmed, icon, color });
      } else {
        const body = { type, name: trimmed, ...(icon && { icon }), ...(color && { color }) };
        const created = await session.request(base, { method: "POST", body });
        onSaved({ ...(created as Category), tags: [] });
      }
    } catch (failure) {
      setBusy(false);
      const code = failure instanceof ApiError ? (failure.code ?? "") : "";
      // el backend antepone FINANCIAL_TRACKING y el contrato antiguo, FINANCIAL
      if (code.endsWith(".DUPLICATE_CATEGORY_NAME")) setNameError(t.duplicateName);
      else if (code === "FAMILY.INSUFFICIENT_ROLE") onRejected("role");
      else if (code.endsWith(".CATEGORY_NOT_FOUND")) onRejected("gone");
      else {
        const offline = failure instanceof ApiError && failure.kind === "network";
        setError(offline ? errors.offline : errors.generic);
      }
    }
  }

  return (
    <FormDialog
      title={category ? t.edit : t.newTitle}
      dirty={dirty}
      busy={busy}
      error={error}
      onSubmit={save}
      onClose={onClose}
    >
      {!category && (
        <fieldset className={styles.choices}>
          <legend>{t.type}</legend>
          {(["EXPENSE", "INCOME"] as const).map((value) => (
            <label key={value} className={styles.chip}>
              <input
                type="radio"
                name="type"
                checked={type === value}
                onChange={() => setType(value)}
              />
              {t.types[value]}
            </label>
          ))}
        </fieldset>
      )}
      <TextField
        label={t.name}
        value={name}
        maxLength={MAX_NAME}
        autoComplete="off"
        error={nameError}
        onChange={(event) => {
          setValues({ ...values, name: event.target.value });
          setNameError(undefined);
        }}
      />
      <p className={styles.counter}>
        {name.length} / {MAX_NAME}
      </p>
      <fieldset className={styles.choices}>
        <legend>{t.icon}</legend>
        <div className={styles.options}>
          {[null, ...Object.keys(iconLabels)].map((key) => (
            <label
              key={key ?? "none"}
              className={styles.option}
              title={key ? iconLabels[key] : t.noIcon}
            >
              <input
                type="radio"
                name="icon"
                aria-label={key ? iconLabels[key] : t.noIcon}
                checked={icon === key}
                onChange={() => setValues({ ...values, icon: key })}
              />
              <CategoryIcon icon={key} color={color ?? "graphite"} />
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className={styles.choices}>
        <legend>{t.color}</legend>
        <div className={styles.options}>
          {[null, ...CATEGORY_COLORS].map((option) => (
            <label
              key={option?.key ?? "auto"}
              className={styles.option}
              title={option?.label ?? t.autoColor}
            >
              <input
                type="radio"
                name="color"
                aria-label={option?.label ?? t.autoColor}
                checked={color === (option?.key ?? null)}
                onChange={() => setValues({ ...values, color: option?.key ?? null })}
              />
              {option ? (
                <span
                  className={styles.swatch}
                  style={{ background: `var(--category-${option.key})` }}
                />
              ) : (
                <span className={styles.auto}>{t.autoShort}</span>
              )}
            </label>
          ))}
        </div>
      </fieldset>
    </FormDialog>
  );
}
