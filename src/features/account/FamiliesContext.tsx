import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { readActiveFamily, saveActiveFamily } from "./activeFamilyStorage";
import { useResource } from "./useResource";

export type Family = {
  familyId: string;
  name: string;
  role: "OWNER" | "MEMBER";
  defaultCurrency?: string;
};

type Families = {
  /** `undefined` mientras no se han podido cargar. */
  families?: Family[];
  active?: Family;
  failed: boolean;
  /** La familia que se estaba viendo dejó de estar en la lista. */
  lost: boolean;
  select: (familyId: string) => void;
  dismissLost: () => void;
  reload: () => void;
};

const FamiliesContext = createContext<Families | null>(null);

export function FamiliesProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const { data, failed, reload } = useResource<Family[]>("/api/me/families");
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
  };
  return <FamiliesContext value={value}>{children}</FamiliesContext>;
}

export function useFamilies() {
  const families = useContext(FamiliesContext);
  if (!families) throw new Error("Falta FamiliesProvider");
  return families;
}
