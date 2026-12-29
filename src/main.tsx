// src/main.tsx
import "@fontsource-variable/inter";
import "./shared/theme/theme.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./app/App";
import { createBrowserSession } from "./features/auth/browserSession";
import { SessionProvider } from "./features/auth/SessionContext";

const root = document.getElementById("root");
if (!root) throw new Error("Falta el elemento #root");

const session = createBrowserSession();
void session.start();

createRoot(root).render(
  <StrictMode>
    <SessionProvider session={session}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </SessionProvider>
  </StrictMode>,
);
