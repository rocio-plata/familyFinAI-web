// src/app/App.tsx
import { useEffect } from "react";
import { Route, Routes } from "react-router";
import { forgetActiveFamily } from "../features/account/activeFamilyStorage";
import { ProfilePage } from "../features/account/ProfilePage";
import { PublicOnly, RequireSession } from "../features/auth/guards";
import { LoginPage } from "../features/auth/LoginPage";
import { LOGIN_PATH, PROFILE_PATH, REGISTER_PATH } from "../features/auth/paths";
import { RegisterPage } from "../features/auth/RegisterPage";
import { useSession } from "../features/auth/SessionContext";
import { InvitationsPage } from "../features/family/InvitationsPage";
import { INVITATIONS_PATH } from "../features/family/paths";
import { forgetLastMethods } from "../features/movements/lastMethod";
import { NotFoundPage } from "../features/not-found/NotFoundPage";
import { SignedInLayout } from "./SignedInLayout";
import { sections } from "./sections";

export function App() {
  const { state } = useSession();

  // no queda nada de la persona al terminar la sesión, sea como sea que termine
  useEffect(() => {
    if (state.status !== "signedOut") return;
    forgetActiveFamily();
    forgetLastMethods();
  }, [state.status]);

  return (
    <Routes>
      <Route element={<PublicOnly />}>
        <Route path={LOGIN_PATH} element={<LoginPage />} />
        <Route path={REGISTER_PATH} element={<RegisterPage />} />
      </Route>
      <Route element={<RequireSession />}>
        <Route element={<SignedInLayout />}>
          {sections.map((section) => (
            <Route
              key={section.path}
              path={"route" in section ? section.route : section.path}
              element={<section.Page />}
            />
          ))}
          <Route path={PROFILE_PATH} element={<ProfilePage />} />
          <Route path={INVITATIONS_PATH} element={<InvitationsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
