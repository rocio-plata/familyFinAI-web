import { useContext, useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { texts } from "../../shared/i18n/es";
import { SubtitleContext } from "../../shared/ui/SubtitleContext";
import { useFamilies } from "../account/FamiliesContext";
import { Dashboard } from "../dashboard/Dashboard";

export function HomePage() {
  const { active } = useFamilies();
  const subtitle = useContext(SubtitleContext);
  const [, setParams] = useSearchParams();
  const familyId = active?.familyId;
  const shown = useRef(familyId);

  // otra familia empieza en su mes en curso y con gastos
  useEffect(() => {
    if (shown.current && familyId && shown.current !== familyId) setParams({}, { replace: true });
    shown.current = familyId;
  }, [familyId, setParams]);

  return (
    <>
      <h1>{texts.sections.home}</h1>
      {subtitle && <p>{subtitle}</p>}
      {active && (
        <Dashboard
          key={active.familyId}
          familyId={active.familyId}
          currency={active.defaultCurrency ?? "CLP"}
        />
      )}
    </>
  );
}
