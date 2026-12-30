import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

const t = texts.paymentMethods;

for (const colorScheme of ["light", "dark"] as const) {
  test(`medios de pago accesibles y sin desbordes a 360 px (${colorScheme})`, async ({ page }) => {
    await mockApi(page, { signedIn: true });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/medios-de-pago");
    await page.getByText(`${t.archivedTitle} (1)`).click();
    await expect(page.getByText("Cheque")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("CA-05 el formulario es accesible a 360 px y devuelve el foco", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/medios-de-pago");
  const rename = page.getByRole("button", { name: t.renameMethod("Efectivo") });
  await rename.click();
  await expect(page.getByRole("textbox", { name: t.name })).toHaveValue("Efectivo");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(rename).toBeFocused();
});

test("CA-07 la confirmación es accesible a 360 px y devuelve el foco", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/medios-de-pago");
  const archive = page.getByRole("button", { name: t.archiveMethod("Efectivo") });
  await archive.click();
  await expect(page.getByRole("dialog")).toContainText(t.archiveMessage);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(archive).toBeFocused();
});
