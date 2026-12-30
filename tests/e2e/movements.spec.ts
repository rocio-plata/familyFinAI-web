import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

for (const colorScheme of ["light", "dark"] as const) {
  test(`movimientos accesibles y sin desbordes a 360 px (${colorScheme})`, async ({ page }) => {
    await mockApi(page, { signedIn: true });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/movimientos");
    await expect(page.getByText("Reembolso")).toBeVisible();
    await page.getByRole("button", { name: texts.movements.all }).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
