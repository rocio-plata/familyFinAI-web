// src/main.tsx
import "@fontsource-variable/inter";
import "./shared/theme/theme.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { App } from "./app/App";
import { createBrowserSession } from "./features/auth/browserSession";
import { SessionProvider } from "./features/auth/SessionContext";

const root = document.getElementById("root");
if (!root) throw new Error("Falta el elemento #root");

const session = createBrowserSession();
void session.start();
// enrutador de datos: permite que atrás cierre un desplegable o pida confirmación
const router = createBrowserRouter([{ path: "*", element: <App /> }]);

createRoot(root).render(
  <StrictMode>
    <SessionProvider session={session}>
      <RouterProvider router={router} />
    </SessionProvider>
  </StrictMode>,
);
