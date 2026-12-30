import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

const t = texts.categories;
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("CA-05 recargar y atrás conservan la categoría abierta", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/categorias");
  const detail = page.getByRole("region", { name: t.detailLabel });
  await page.getByRole("link", { name: /Alimentación/ }).click();
  await expect(detail).toBeVisible();
  await page.reload();
  await expect(detail.getByRole("heading", { name: "Alimentación" })).toBeVisible();
  // en ancho, la lista sigue al lado
  await expect(page.getByRole("link", { name: /Casa/ })).toBeVisible();
  await page.goBack();
  await expect(detail).toBeHidden();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`categorías accesibles y sin desbordes, en ancho y a 360 px (${colorScheme})`, async ({
    page,
  }) => {
    await mockApi(page, { signedIn: true });
    await page.emulateMedia({ colorScheme });
    for (const width of [1280, 360]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/categorias");
      await page.getByText(`${t.archivedTitle} (1)`).click();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.getByRole("link", { name: /Alimentación/ }).click();
      await expect(page.getByRole("region", { name: t.detailLabel })).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
    }
    // en estrecho se ve una cosa cada vez
    await expect(page.getByRole("link", { name: /Casa/ })).toBeHidden();
    await page.getByRole("link", { name: t.back }).click();
    await expect(page.getByRole("link", { name: /Casa/ })).toBeVisible();
  });
}
