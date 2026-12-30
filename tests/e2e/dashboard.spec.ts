import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

for (const scheme of ["light", "dark"] as const) {
  for (const width of [360, 1280]) {
    test(`«Inicio» es accesible a ${width} px en ${scheme}`, async ({ page }) => {
      await mockApi(page, { signedIn: true });
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 740 });
      await page.goto("/");
      await expect(page.getByRole("img", { name: texts.dashboard.chart })).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}
