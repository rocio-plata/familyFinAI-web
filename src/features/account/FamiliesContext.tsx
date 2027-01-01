import { createContext, type ReactNode, useContext, useEffect, useRef, useState } from "react";
import { useSession } from "../auth/SessionContext";
import { readActiveFamily, saveActiveFamily } from "./activeFamilyStorage";
import { useResource } from "./useResource";

export type Family = {
  familyId: string;
  name: string;
  role: "OWNER" | "MEMBER";
  defaultCurrency?: string;
  memberCount?: number;
};

type Families = {
  userId: string;
  /** `undefined` mientras no se han podido cargar. */
  families?: Family[];
  active?: Family;
  failed: boolean;
  /** La familia que se estaba viendo dejó de estar en la lista. */
  lost: boolean;
  /** Nombre de la familia que la persona acaba de eliminar. */
  deleted?: string;
  select: (familyId: string) => void;
  /** Quita el aviso de familia perdida o eliminada. */
  dismissLost: () => void;
  reload: () => void;
  /** Una recién creada: queda en la lista y activa. */
  add: (family: Family) => void;
  /** La primera pasa a ser la favorita; la activa no cambia. Falla si no se pudo guardar. */
  reorder: (familyIds: string[]) => Promise<void>;
  rename: (familyId: string, name: string) => void;
  /** Salida propia: pasa a la favorita sin avisar de que se perdió. */
  leave: (familyId: string) => void;
  /** Se pide eliminarla: si desaparece de la lista es por eso. `false` si se rechazó. */
  deleting: (family: Family, sent?: boolean) => void;
  /** Eliminada: como `leave`, con el aviso de que se eliminó. */
  remove: (family: Family) => void;
};

const FamiliesContext = createContext<Families | null>(null);

export function FamiliesProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const { session } = useSession();
  const { data, failed, reload, update } = useResource<Family[]>("/api/me/families");
  const [chosen, setChosen] = useState(() => readActiveFamily(userId));
  const [lost, setLost] = useState(false);
  const [deleted, setDeleted] = useState<string>();
  const expected = useRef<Family>(undefined);
  const active = data?.find((family) => family.familyId === chosen) ?? data?.[0];

  // la favorita solo decide al entrar: después la activa no cambia aunque se reordenen
  useEffect(() => {
    if (!data || active?.familyId === chosen) return;
    if (expected.current && expected.current.familyId === chosen) {
      setDeleted(expected.current.name);
      expected.current = undefined;
    } else if (chosen) setLost(true);
    setChosen(active?.familyId);
  }, [data, active, chosen]);

  useEffect(() => {
    if (chosen) saveActiveFamily(userId, chosen);
  }, [userId, chosen]);

  const clearNotices = () => {
    setLost(false);
    setDeleted(undefined);
  };

  const leave = (familyId: string) => {
    setChosen(data?.find((family) => family.familyId !== familyId)?.familyId);
    update((list) => list.filter((family) => family.familyId !== familyId));
    reload();
  };

  const value = {
    userId,
    families: data,
    active,
    failed,
    lost,
    deleted,
    reload,
    select: (familyId: string) => {
      setChosen(familyId);
      clearNotices();
    },
    dismissLost: clearNotices,
    add: (family: Family) => {
      update((list) => [...list.filter((one) => one.familyId !== family.familyId), family]);
      setChosen(family.familyId);
      clearNotices();
      reload();
    },
    rename: (familyId: string, name: string) => {
      update((list) =>
        list.map((family) => (family.familyId === familyId ? { ...family, name } : family)),
      );
      reload();
    },
    leave,
    deleting: (family: Family, sent = true) => {
      expected.current = sent ? family : undefined;
    },
    remove: (family: Family) => {
      expected.current = undefined;
      setLost(false);
      setDeleted(family.name);
      leave(family.familyId);
    },
    reorder: async (familyIds: string[]) => {
      // se ve al momento; si no se guarda, vuelve lo del backend
      update((list) =>
        [...list].sort((a, b) => familyIds.indexOf(a.familyId) - familyIds.indexOf(b.familyId)),
      );
      try {
        await session.request("/api/me/families/order", {
          method: "PUT",
          body: { orderedFamilyIds: familyIds },
        });
      } catch (failure) {
        reload();
        throw failure;
      }
    },
  };
  return <FamiliesContext value={value}>{children}</FamiliesContext>;
}

export function useFamilies() {
  const families = useContext(FamiliesContext);
  if (!families) throw new Error("Falta FamiliesProvider");
  return families;
}
