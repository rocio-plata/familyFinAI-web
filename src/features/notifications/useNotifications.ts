import { useEffect, useRef, useState } from "react";
import { useAccount } from "../account/AccountContext";
import { useResource } from "../account/useResource";
import { useSession } from "../auth/SessionContext";
import { type AppNotification, merged } from "./rules";

const PAGE = 20;
const path = (offset: number) => `/api/me/notifications?limit=${PAGE}&offset=${offset}`;

type Page = { items: AppNotification[]; total: number };
type Change = (item: AppNotification) => AppNotification;

/**
 * La primera tanda se vuelve a pedir al regresar a la pestaña; lo ya cargado se conserva, también lo
 * que las nuevas empujan fuera de ella.
 */
export function useNotifications() {
  const { session } = useSession();
  const { unread, reloadUnread } = useAccount();
  const first = useResource<Page>(path(0));
  const [known, setKnown] = useState<AppNotification[]>([]);
  const [exhausted, setExhausted] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const loading = useRef(false);

  useEffect(() => {
    if (first.data) setKnown((items) => merged(items, first.data?.items ?? []));
  }, [first.data]);

  // al abrir, el número se pone al día con la lista
  useEffect(() => reloadUnread(), [reloadUnread]);

  const patch = (change: Change) => {
    first.update((page) => ({ ...page, items: page.items.map(change) }));
    setKnown((items) => items.map(change));
  };

  /** Falla si no se pudo pedir; una sola petición a la vez. */
  async function loadMore() {
    if (loading.current) return;
    loading.current = true;
    setLoadingMore(true);
    try {
      const next = (await session.request(path(known.length))) as Page;
      if (!next.items.length) setExhausted(true);
      setKnown((items) => merged(items, next.items));
    } finally {
      loading.current = false;
      setLoadingMore(false);
    }
  }

  return {
    // hasta que el efecto los recoge, los de la primera tanda
    items: first.data && !known.length ? first.data.items : known,
    loaded: !!first.data,
    failed: first.failed,
    hasMore: !exhausted && !!first.data && known.length < first.data.total,
    loadingMore,
    unread,
    reload: first.reload,
    reloadUnread,
    patch,
    loadMore,
  };
}
