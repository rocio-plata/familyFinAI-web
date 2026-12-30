import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { problemText } from "../../shared/errors";
import { texts } from "../../shared/i18n/es";
import { useBackHandler } from "../../shared/ui/back";
import { Icon } from "../../shared/ui/Icon";
import { useDismiss } from "../../shared/ui/useDismiss";
import { moved } from "../categories/rules";
import { NewFamilyDialog } from "../family/NewFamilyDialog";
import { FAMILY_PATH } from "../family/paths";
import styles from "./account.module.css";
import { type Family, useFamilies } from "./FamiliesContext";

const t = texts.header;

export function FamilySelector() {
  const { families, active, failed, select, reorder } = useFamilies();
  const [open, setOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();

  // biome-ignore lint/correctness/useExhaustiveDependencies: cambiar de sección cierra la lista
  useEffect(() => setOpen(false), [pathname]);

  const dismiss = useCallback(() => setOpen(false), []);
  const close = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);
  useDismiss(open, containerRef, dismiss, buttonRef);

  if (!active) {
    const status = families ? t.noFamilies : failed ? "" : t.loadingFamilies;
    return (
      <p className={styles.status} role="status">
        {status}
      </p>
    );
  }

  return (
    <div ref={containerRef} className={styles.selector}>
      <button
        type="button"
        ref={buttonRef}
        className={styles.current}
        title={active.name}
        aria-expanded={open}
        aria-controls="family-list"
        onClick={() => setOpen(!open)}
      >
        <span className={styles.currentText}>
          <span className={styles.visuallyHidden}>{t.activeFamily} </span>
          <strong>{active.name}</strong>
          <span>{t.roles[active.role]}</span>
        </span>
        <Icon name="expand" />
      </button>
      {open && (
        <FamilyList
          families={families ?? []}
          activeId={active.familyId}
          onSelect={(familyId) => {
            select(familyId);
            close();
          }}
          onClose={close}
          onReorder={reorder}
          onCreate={() => {
            // el foco vuelve aquí al cerrar el diálogo
            close();
            setCreating(true);
          }}
        />
      )}
      {creating && <NewFamilyDialog onClose={() => setCreating(false)} />}
    </div>
  );
}

type ListProps = {
  families: Family[];
  activeId: string;
  onSelect: (familyId: string) => void;
  /** Cierra y devuelve el foco al botón. */
  onClose: () => void;
  onReorder: (familyIds: string[]) => Promise<void>;
  onCreate: () => void;
};

function FamilyList(props: ListProps) {
  const { families, activeId, onSelect, onClose, onReorder, onCreate } = props;
  const listRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  // atrás cierra la lista sin salir de la sección
  useBackHandler(onClose);

  useEffect(() => {
    listRef.current?.querySelector<HTMLButtonElement>("[aria-current]")?.focus();
  }, []);

  async function move(from: number, to: number) {
    if (saving || to < 0 || to >= families.length) return;
    setSaving(true);
    setError(undefined);
    try {
      await onReorder(
        moved(
          families.map(({ familyId }) => familyId),
          from,
          to,
        ),
      );
    } catch (failure) {
      setError(problemText(failure));
    }
    setSaving(false);
  }

  return (
    <div ref={listRef} id="family-list" className={styles.list}>
      <ul aria-label={t.families}>
        {families.map((family, index) => (
          <li key={family.familyId}>
            <button
              type="button"
              className={styles.option}
              aria-current={family.familyId === activeId || undefined}
              onClick={() => onSelect(family.familyId)}
            >
              <span className={styles.optionText}>
                <strong>{family.name}</strong>
                <span>
                  {t.roles[family.role]}
                  {family.memberCount !== undefined &&
                    ` · ${texts.family.members(family.memberCount)}`}
                </span>
              </span>
              {family.familyId === activeId && <Icon name="check" />}
            </button>
            {families.length > 1 &&
              (
                [
                  [-1, "↑", texts.family.moveUp],
                  [1, "↓", texts.family.moveDown],
                ] as const
              ).map(([by, sign, label]) => (
                <button
                  key={sign}
                  type="button"
                  className={styles.move}
                  aria-label={label(family.name)}
                  // no se deshabilita del todo para no perder el foco al llegar al borde
                  aria-disabled={saving || index + by < 0 || index + by >= families.length}
                  onClick={() => move(index, index + by)}
                >
                  {sign}
                </button>
              ))}
          </li>
        ))}
      </ul>
      {error && <p role="alert">{error}</p>}
      <Link to={FAMILY_PATH} className={styles.option} onClick={onClose}>
        {texts.family.mine}
      </Link>
      <button type="button" className={styles.option} onClick={onCreate}>
        {texts.family.create}
      </button>
    </div>
  );
}
