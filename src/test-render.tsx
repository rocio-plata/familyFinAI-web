// La aplicación con un enrutador en memoria, para los tests de componentes.
import { render } from "@testing-library/react";
import { createMemoryRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import { App } from "./app/App";
import { SessionProvider } from "./features/auth/SessionContext";
import type { Session } from "./features/auth/session";

export function renderApp(session: Session, path = "/") {
  const router = createMemoryRouter([{ path: "*", element: <App /> }], { initialEntries: [path] });
  render(
    <SessionProvider session={session}>
      <RouterProvider router={router} />
    </SessionProvider>,
  );
  return router;
}
