import {
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { useBlocker } from "react-router";

const BackContext = createContext<RefObject<(() => void)[]> | null>(null);

/**
 * Un solo bloqueo de «atrás», registrado antes de que se abra nada: el de `useBlocker` tarda en
 * activarse y, puesto al abrir un desplegable, un «atrás» inmediato cambiaba de sección.
 */
export function BackProvider({ children }: { children: ReactNode }) {
  const handlers = useRef<(() => void)[]>([]);
  const blocker = useBlocker(
    useCallback(
      ({ historyAction }: { historyAction: string }) =>
        historyAction === "POP" && handlers.current.length > 0,
      [],
    ),
  );

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    blocker.reset();
    handlers.current.at(-1)?.();
  }, [blocker]);

  return <BackContext value={handlers}>{children}</BackContext>;
}

/** Mientras el componente esté montado, «atrás» llama a `onBack` en lugar de navegar. */
export function useBackHandler(onBack: () => void) {
  const handlers = useContext(BackContext);
  if (!handlers) throw new Error("Falta BackProvider");
  const latest = useRef(onBack);

  useLayoutEffect(() => {
    latest.current = onBack;
  });

  useLayoutEffect(() => {
    const handler = () => latest.current();
    handlers.current.push(handler);
    return () => {
      handlers.current.splice(handlers.current.indexOf(handler), 1);
    };
  }, [handlers]);
}
