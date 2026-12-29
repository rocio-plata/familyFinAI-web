// src/app/App.tsx
import { Route, Routes } from "react-router";
import { PublicOnly, RequireSession } from "../features/auth/guards";
import { LoginPage } from "../features/auth/LoginPage";
import { LOGIN_PATH, REGISTER_PATH } from "../features/auth/paths";
import { RegisterPage } from "../features/auth/RegisterPage";
import { NotFoundPage } from "../features/not-found/NotFoundPage";
import { Layout } from "./Layout";
import { sections } from "./sections";

export function App() {
  return (
    <Routes>
      <Route element={<PublicOnly />}>
        <Route path={LOGIN_PATH} element={<LoginPage />} />
        <Route path={REGISTER_PATH} element={<RegisterPage />} />
      </Route>
      <Route element={<RequireSession />}>
        <Route element={<Layout />}>
          {sections.map(({ path, Page }) => (
            <Route key={path} path={path} element={<Page />} />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
