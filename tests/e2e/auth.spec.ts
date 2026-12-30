import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

const t = texts.auth;
const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const field = (page: Page, label: string) => page.getByRole("textbox", { name: label });
const password = (page: Page) => page.locator('input[name="password"]');

test("CA-07 abre la sección pedida después de entrar y atrás no vuelve al acceso", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/presupuestos");
  await page.goto("/reportes");
  await expect(heading(page)).toHaveText(t.loginTitle);

  await field(page, t.email).fill("ana@example.com");
  await password(page).fill("secreta12");
  await password(page).press("Enter");

  await expect(heading(page)).toHaveText(texts.sections.reports);
  await page.reload();
  await expect(heading(page)).toHaveText(texts.sections.reports);
  await page.goBack();
  await expect(heading(page)).not.toHaveText(t.loginTitle);
});

test("CA-04 cambiar de formulario con un campo vacío enfocado no pierde el clic", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/iniciar-sesion");
  await field(page, t.email).focus();
  await page.getByRole("link", { name: t.toRegister.link }).click();
  await expect(heading(page)).toHaveText(t.registerTitle);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`acceso sin fallos de accesibilidad ni desbordes a 360 px (${colorScheme})`, async ({
    page,
  }) => {
    await mockApi(page);
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 740 });
    for (const [path, submit] of [
      ["/iniciar-sesion", t.loginSubmit],
      ["/crear-cuenta", t.registerSubmit],
    ] as const) {
      await page.goto(path);
      await page.getByRole("button", { name: submit }).click();
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
  });
}

async function logout(page: Page) {
  await page.getByRole("button", { name: texts.header.profile }).click();
  await page.getByRole("button", { name: t.logout }).click();
  await page.getByRole("dialog").getByRole("button", { name: t.logout }).click();
}

test("CA-11 y CA-12 cerrar sesión afecta a todas las pestañas y atrás no muestra nada", async ({
  context,
  page,
}) => {
  await mockApi(context, { signedIn: true });
  await page.goto("/movimientos");
  // navegación dentro de la web, como al usar el menú
  await page.getByRole("link", { name: texts.sections.reports }).click();
  const second = await context.newPage();
  await second.goto("/presupuestos");
  await expect(heading(second)).toHaveText(texts.sections.budgets);

  await logout(page);

  await expect(heading(page)).toHaveText(t.loginTitle);
  await expect(heading(second)).toHaveText(t.loginTitle);
  await page.goBack();
  await expect(heading(page)).toHaveText(t.loginTitle);
  await field(page, t.email).fill("ana@example.com");
  await password(page).fill("secreta12");
  await password(page).press("Enter");
  await expect(heading(page)).toHaveText(texts.sections.home);
  await expect(heading(second)).not.toHaveText(t.loginTitle);
});

test("el menú y la confirmación se usan con teclado y no tienen fallos de accesibilidad", async ({
  page,
}) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/");
  const avatar = page.getByRole("button", { name: texts.header.profile });
  await avatar.focus();
  await page.keyboard.press("Enter");
  const profile = page.getByRole("link", { name: texts.header.profileLink });
  await expect(profile).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(avatar).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(profile).toBeFocused();
  // webkit no tabula por enlaces, así que se enfoca el botón directamente
  await page.getByRole("button", { name: t.logout }).press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(avatar).toBeFocused();
});

test("CA-14 avisa de que el servidor está despertando y entra sin recargar", async ({ page }) => {
  await mockApi(page, { signedIn: true, delay: 7_000 });
  await page.goto("/");
  await expect(page.getByText(t.slow)).toBeVisible({ timeout: 6_500 });
  await expect(heading(page)).toHaveText(texts.sections.home, { timeout: 10_000 });
});
