import { type PointerEvent, type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { texts } from "../../shared/i18n/es";
import styles from "./categories.module.css";
import { moved } from "./rules";

const t = texts.categories;

type Item = { id: string; name: string; icon?: ReactNode };

type Props = {
  label: string;
  items: Item[];
  /** Guardando: no admite otro movimiento. */
  busy: boolean;
  onReorder: (ids: string[]) => void;
};

type Drag = { id: string; from: number; to: number; startY: number; dy: number; centers: number[] };

/** Lista que se ordena arrastrando desde el asa o con los botones de subir y bajar. */
export function SortableList({ label, items, busy, onReorder }: Props) {
  const list = useRef<HTMLUListElement>(null);
  const [drag, setDrag] = useState<Drag>();
  const [announcement, setAnnouncement] = useState("");
  const focus = useRef<HTMLButtonElement>(null);
  const ids = items.map(({ id }) => id);

  // al mover su fila, el navegador quita el foco al botón pulsado
  useLayoutEffect(() => {
    focus.current?.focus();
    focus.current = null;
  });

  function move(from: number, to: number) {
    const item = items[from];
    const target = Math.min(Math.max(to, 0), items.length - 1);
    if (busy || !item || target === from) return;
    setAnnouncement(t.movedTo(item.name, target + 1, items.length));
    onReorder(moved(ids, from, target));
  }

  function start(event: PointerEvent<HTMLElement>, from: number, id: string) {
    if (busy || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const centers = [...(list.current?.children ?? [])].map((row) => {
      const { top, height } = row.getBoundingClientRect();
      return top + height / 2;
    });
    setDrag({ id, from, to: from, startY: event.clientY, dy: 0, centers });
  }

  function over(event: PointerEvent) {
    if (!drag) return;
    const dy = event.clientY - drag.startY;
    const center = (drag.centers[drag.from] ?? 0) + dy;
    const to = drag.centers.filter((other, index) => index !== drag.from && other < center).length;
    setDrag({ ...drag, dy, to });
  }

  function drop() {
    if (!drag) return;
    move(drag.from, drag.to);
    setDrag(undefined);
  }

  /** Cuánto se aparta cada fila para dejar sitio a la que se arrastra. */
  function shift(index: number) {
    if (!drag) return 0;
    if (index === drag.from) return drag.dy;
    const next = drag.from === 0 ? 1 : drag.from - 1;
    const step = Math.abs((drag.centers[next] ?? 0) - (drag.centers[drag.from] ?? 0));
    if (index > drag.from && index <= drag.to) return -step;
    if (index < drag.from && index >= drag.to) return step;
    return 0;
  }

  return (
    <>
      <ul ref={list} className={styles.sortable} aria-label={label}>
        {items.map((item, index) => (
          <li
            key={item.id}
            className={drag?.id === item.id ? styles.dragging : undefined}
            style={{ transform: drag ? `translateY(${shift(index)}px)` : undefined }}
          >
            {/* solo para puntero: con teclado y lector de pantalla se usan los botones */}
            <span
              className={styles.handle}
              aria-hidden="true"
              onPointerDown={(event) => start(event, index, item.id)}
              onPointerMove={over}
              onPointerUp={drop}
              onPointerCancel={() => setDrag(undefined)}
            >
              ⠿
            </span>
            {item.icon}
            <strong>{item.name}</strong>
            {(
              [
                ["↑", t.moveUp(item.name), index - 1],
                ["↓", t.moveDown(item.name), index + 1],
              ] as const
            ).map(([arrow, name, to]) => (
              <button
                key={arrow}
                type="button"
                className={styles.tagAction}
                aria-label={name}
                // no `disabled`: perdería el foco mientras se guarda
                aria-disabled={busy || to < 0 || to >= items.length}
                onClick={(event) => {
                  focus.current = event.currentTarget;
                  move(index, to);
                }}
              >
                {arrow}
              </button>
            ))}
          </li>
        ))}
      </ul>
      <p className={styles.announcement} role="status">
        {announcement}
      </p>
    </>
  );
}
