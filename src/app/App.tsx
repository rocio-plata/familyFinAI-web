// src/app/App.tsx
import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router";
import { forgetActiveFamily } from "../features/account/activeFamilyStorage";
import { ProfilePage } from "../features/account/ProfilePage";
import { AssistantPage } from "../features/assistant/AssistantPage";
import { ASSISTANT_PATH } from "../features/assistant/paths";
import { PublicOnly, RequireSession } from "../features/auth/guards";
import { LoginPage } from "../features/auth/LoginPage";
import { LOGIN_PATH, PROFILE_PATH, REGISTER_PATH } from "../features/auth/paths";
import { RegisterPage } from "../features/auth/RegisterPage";
import { useSession } from "../features/auth/SessionContext";
import { forgetLastMethods } from "../features/movements/lastMethod";
import { NotFoundPage } from "../features/not-found/NotFoundPage";
import { NotificationsPage } from "../features/notifications/NotificationsPage";
import { INVITATIONS_PATH, NOTIFICATIONS_PATH } from "../features/notifications/paths";
import { forgetDismissed } from "../features/proposals/dismissed";
import { SignedInLayout } from "./SignedInLayout";
import { sections } from "./sections";

export function App() {
  const { state } = useSession();

  // no queda nada de la persona al terminar la sesión, sea como sea que termine
  useEffect(() => {
    if (state.status !== "signedOut") return;
    forgetActiveFamily();
    forgetLastMethods();
    forgetDismissed();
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
          <Route path={ASSISTANT_PATH} element={<AssistantPage />} />
          <Route path={PROFILE_PATH} element={<ProfilePage />} />
          <Route path={NOTIFICATIONS_PATH} element={<NotificationsPage />} />
          <Route path={INVITATIONS_PATH} element={<Navigate to={NOTIFICATIONS_PATH} replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
