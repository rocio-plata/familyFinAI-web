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
