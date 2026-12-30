import { useState } from "react";
import { texts } from "../../shared/i18n/es";
import { PlaceholderPage } from "../../shared/ui/PlaceholderPage";
import { useFamilies } from "../account/FamiliesContext";
import { NewMovement } from "../movements/NewMovement";

export function HomePage() {
  const { active } = useFamilies();

  return (
    <>
      <PlaceholderPage title={texts.sections.home} />
      {active && (
        <QuickAdd
          key={active.familyId}
          familyId={active.familyId}
          currency={active.defaultCurrency ?? "CLP"}
        />
      )}
    </>
  );
}

function QuickAdd({ familyId, currency }: { familyId: string; currency: string }) {
  const [saved, setSaved] = useState(false);

  return (
    <>
      <NewMovement
        familyId={familyId}
        currency={currency}
        onSaved={() => setSaved(true)}
        onStale={() => {}}
      />
      {saved && <p role="status">{texts.movements.form.saved}</p>}
    </>
  );
}
