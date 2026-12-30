// tests/e2e/scaffold.spec.ts
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

const sections = [
  ["/", texts.sections.home],
  ["/movimientos", texts.sections.movements],
  ["/reportes", texts.sections.reports],
  ["/presupuestos", texts.sections.budgets],
  ["/ia", texts.sections.ai],
] as const;

const menu = (page: Page) => page.getByRole("navigation", { name: texts.menu.label });
const heading = (page: Page) => page.getByRole("heading", { level: 1 });

test.beforeEach(({ page }) => mockApi(page, { signedIn: true }));

test("CA-01 Inicio muestra la identidad de FamilyFin AI", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(`${texts.sections.home} · ${texts.appName}`);
  await expect(menu(page).getByText(texts.appName)).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("font-family", /Inter Variable/);
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(() =>
    [...document.fonts].some((f) => f.family === "Inter Variable" && f.status === "loaded"),
  );
  expect(loaded).toBe(true);
});

test("CA-03 recarga, enlace directo, atrás y adelante", async ({ page }) => {
  await page.goto("/reportes");
  await expect(heading(page)).toHaveText(texts.sections.reports);
  await page.reload();
  await expect(heading(page)).toHaveText(texts.sections.reports);
  await menu(page).getByRole("link", { name: texts.sections.budgets }).click();
  await page.goBack();
  await expect(heading(page)).toHaveText(texts.sections.reports);
  await page.goForward();
  await expect(heading(page)).toHaveText(texts.sections.budgets);
});

test("CA-05 una dirección inexistente", async ({ page }) => {
  await page.goto("/no-existe");
  await expect(heading(page)).toHaveText(texts.notFound.title);
  await page.getByRole("link", { name: texts.notFound.back }).click();
  await expect(heading(page)).toHaveText(texts.sections.home);
});

test("CA-06 el tema sigue al sistema", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(238, 252, 250)");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(38, 51, 49)");
});

for (const width of [360, 768, 1280]) {
  test(`CA-07 sin desplazamiento horizontal a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const [path] of sections) {
      await page.goto(path);
      await expect(heading(page)).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
    const button = page.getByRole("button", { name: texts.menu.open });
    if (width >= 1024) {
      await expect(button).toBeHidden();
      await expect(menu(page)).toBeVisible();
      return;
    }
    await expect(menu(page)).toBeHidden();
    await button.click();
    await expect(menu(page)).toBeVisible();
    await page.getByRole("button", { name: texts.menu.close }).click();
    await expect(menu(page)).toBeHidden();
  });
}

test("CA-08 el menú se usa solo con teclado", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: texts.menu.open }).focus();
  await page.keyboard.press("Enter");
  await expect(menu(page).getByRole("link", { name: texts.sections.home })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: texts.menu.open })).toBeFocused();
  await page.keyboard.press("Enter");
  await menu(page).getByRole("link", { name: texts.sections.ai, exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(heading(page)).toHaveText(texts.sections.ai);
  await expect(page.getByRole("main")).toBeFocused();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`CA-08 sin fallos de accesibilidad (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    for (const [path] of sections) {
      await page.goto(path);
      await expect(heading(page)).toBeVisible();
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
    }
  });
}
