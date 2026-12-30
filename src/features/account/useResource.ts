import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "../auth/SessionContext";

/**
 * Datos del backend que se vuelven a pedir al regresar a la pestaña o recuperar la conexión. Un fallo
 * conserva lo que ya se mostraba y una respuesta anterior a la última petición se descarta.
 */
export function useResource<T>(path: string) {
  const { session } = useSession();
  const [state, setState] = useState<{ data?: T; failed: boolean; error?: unknown }>({
    failed: false,
  });
  const latest = useRef(0);

  const reload = useCallback(() => {
    latest.current += 1;
    const id = latest.current;
    setState(({ data }) => ({ data, failed: false }));
    session.request(path).then(
      (data) => {
        if (id === latest.current) setState({ data: data as T, failed: false });
      },
      (error) => {
        if (id === latest.current) setState(({ data }) => ({ data, failed: true, error }));
      },
    );
  }, [session, path]);

  useEffect(() => {
    reload();
    const onVisible = () => {
      if (document.visibilityState === "visible") reload();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", reload);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", reload);
    };
  }, [reload]);

  /** Aplica un cambio propio; una respuesta pedida antes ya no lo pisa. */
  const update = useCallback((change: (data: T) => T) => {
    latest.current += 1;
    setState(({ data }) => ({ data: data && change(data), failed: false }));
  }, []);

  return { ...state, reload, update };
}
