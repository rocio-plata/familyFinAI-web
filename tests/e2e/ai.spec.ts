import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

const t = texts.ai;

for (const colorScheme of ["light", "dark"] as const) {
  test(`IA y la revisión, sin fallos de accesibilidad ni desbordes a 360 px (${colorScheme})`, async ({
    page,
    context,
  }) => {
    await mockApi(context, { signedIn: true });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/ia");
    await expect(page.getByRole("list", { name: t.pending })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

    // la revisión de una pendiente; al cerrarla sigue pendiente
    await page.getByRole("list", { name: t.pending }).getByRole("link").click();
    const dialog = page.getByRole("dialog", { name: t.review.title });
    await expect(dialog.getByText(t.review.badge)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await dialog.getByRole("button", { name: t.review.close }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("list", { name: t.pending })).toBeVisible();
  });
}
