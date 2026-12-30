import { useCallback, useEffect, useRef, useState } from "react";
import { useBlocker, useLocation } from "react-router";
import { texts } from "../../shared/i18n/es";
import { Icon } from "../../shared/ui/Icon";
import { useDismiss } from "../../shared/ui/useDismiss";
import styles from "./account.module.css";
import { type Family, useFamilies } from "./FamiliesContext";

const t = texts.header;

export function FamilySelector() {
  const { families, active, failed, select } = useFamilies();
  const [open, setOpen] = useState(false);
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
        />
      )}
    </div>
  );
}

function FamilyList({
  families,
  activeId,
  onSelect,
  onClose,
}: {
  families: Family[];
  activeId: string;
  onSelect: (familyId: string) => void;
  /** Cierra y devuelve el foco al botón. */
  onClose: () => void;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  // atrás cierra la lista sin salir de la sección
  const blocker = useBlocker(({ historyAction }) => historyAction === "POP");

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    blocker.reset();
    onClose();
  }, [blocker, onClose]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLButtonElement>("[aria-current]")?.focus();
  }, []);

  return (
    <ul ref={listRef} id="family-list" className={styles.list} aria-label={t.families}>
      {families.map((family) => (
        <li key={family.familyId}>
          <button
            type="button"
            className={styles.option}
            aria-current={family.familyId === activeId || undefined}
            onClick={() => onSelect(family.familyId)}
          >
            <span className={styles.optionText}>
              <strong>{family.name}</strong>
              <span>{t.roles[family.role]}</span>
            </span>
            {family.familyId === activeId && <Icon name="check" />}
          </button>
        </li>
      ))}
    </ul>
  );
}
