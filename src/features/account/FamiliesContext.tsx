import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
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
  select: (familyId: string) => void;
  dismissLost: () => void;
  reload: () => void;
  /** Una recién creada: queda en la lista y activa. */
  add: (family: Family) => void;
  /** La primera pasa a ser la favorita; la activa no cambia. Falla si no se pudo guardar. */
  reorder: (familyIds: string[]) => Promise<void>;
  /** Salida propia: pasa a la favorita sin avisar de que se perdió. */
  leave: (familyId: string) => void;
};

const FamiliesContext = createContext<Families | null>(null);

export function FamiliesProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const { session } = useSession();
  const { data, failed, reload, update } = useResource<Family[]>("/api/me/families");
  const [chosen, setChosen] = useState(() => readActiveFamily(userId));
  const [lost, setLost] = useState(false);
  const active = data?.find((family) => family.familyId === chosen) ?? data?.[0];

  // la favorita solo decide al entrar: después la activa no cambia aunque se reordenen
  useEffect(() => {
    if (!data || active?.familyId === chosen) return;
    if (chosen) setLost(true);
    setChosen(active?.familyId);
  }, [data, active, chosen]);

  useEffect(() => {
    if (chosen) saveActiveFamily(userId, chosen);
  }, [userId, chosen]);

  const value = {
    userId,
    families: data,
    active,
    failed,
    lost,
    reload,
    select: (familyId: string) => {
      setChosen(familyId);
      setLost(false);
    },
    dismissLost: () => setLost(false),
    add: (family: Family) => {
      update((list) => [...list.filter((one) => one.familyId !== family.familyId), family]);
      setChosen(family.familyId);
      setLost(false);
      reload();
    },
    leave: (familyId: string) => {
      setChosen(data?.find((family) => family.familyId !== familyId)?.familyId);
      update((list) => list.filter((family) => family.familyId !== familyId));
      reload();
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
