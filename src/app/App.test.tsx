// src/app/App.test.tsx
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, test } from "vitest";
import { createSession, type Session } from "../features/auth/session";
import { texts } from "../shared/i18n/es";
import { fakeApi, signedIn } from "../test-api";
import { renderApp } from "../test-render";
import { sections } from "./sections";

let session: Session;

beforeAll(async () => {
  const api = fakeApi({ "/api/auth/web/refresh": [signedIn] });
  const family = { familyId: "f1", name: "Familia Uno", role: "OWNER" };
  session = createSession({
    fetch: async (path, init) =>
      path === "/api/me/families" ? new Response(JSON.stringify([family])) : api.fetch(path, init),
  });
  await session.start();
});

const open = (path = "/") => renderApp(session, path);
const menu = () => screen.getByRole("navigation", { name: texts.menu.label });
const title = () => screen.getByRole("heading", { level: 1 }).textContent;

describe("andamiaje", () => {
  test("el menú ofrece las ocho secciones en orden", () => {
    open();
    const labels = within(menu())
      .getAllByRole("link")
      .map((link) => link.textContent);
    expect(labels).toEqual([
      "Inicio",
      "Movimientos",
      "Reportes",
      "Presupuestos",
      "IA",
      "Categorías",
      "Medios de pago",
      "Mi familia",
    ]);
  });

  test("cada sección muestra su página, se marca y pone el título", async () => {
    open();
    for (const { label } of sections) {
      const link = within(menu()).getByRole("link", { name: label });
      await userEvent.click(link);
      expect(title()).toBe(label);
      expect(link.getAttribute("aria-current")).toBe("page");
      expect(document.title).toBe(`${label} · ${texts.appName}`);
    }
  });

  test.each(sections)("la cabecera está en $path", async ({ path }) => {
    open(path);
    const header = within(screen.getByRole("banner"));
    await header.findByRole("button", {
      name: new RegExp(`${texts.header.activeFamily}\\s*Familia Uno`),
    });
    header.getByRole("button", { name: texts.header.notifications });
    header.getByRole("button", { name: texts.header.profile });
  });

  test("una dirección inexistente ofrece volver a Inicio", async () => {
    open("/no-existe");
    expect(title()).toBe(texts.notFound.title);
    await userEvent.click(screen.getByRole("link", { name: texts.notFound.back }));
    expect(title()).toBe(texts.sections.home);
  });

  test("el botón del menú lo abre con el foco dentro y Escape lo cierra", async () => {
    open();
    const button = screen.getByRole("button", { name: texts.menu.open });
    await userEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement?.textContent).toBe(texts.sections.home);
    await userEvent.keyboard("{Escape}");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
  });

  test("elegir una sección cierra el menú y lleva el foco al contenido", async () => {
    open();
    await userEvent.click(screen.getByRole("button", { name: texts.menu.open }));
    await userEvent.click(within(menu()).getByRole("link", { name: texts.sections.reports }));
    expect(screen.getByRole("button", { name: texts.menu.open })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("main"));
  });

  test("el enlace de salto lleva el foco al contenido", async () => {
    open();
    await userEvent.click(screen.getByRole("link", { name: texts.skipToContent }));
    expect(document.activeElement).toBe(screen.getByRole("main"));
  });
});
