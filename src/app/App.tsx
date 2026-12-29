// src/app/App.tsx
import { Route, Routes } from "react-router";
import { NotFoundPage } from "../features/not-found/NotFoundPage";
import { Layout } from "./Layout";
import { sections } from "./sections";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {sections.map(({ path, Page }) => (
          <Route key={path} path={path} element={<Page />} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
