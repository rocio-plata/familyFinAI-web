import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

const t = texts.reports;

for (const colorScheme of ["light", "dark"] as const) {
  test(`reportes sin fallos de accesibilidad ni desbordes a 360 px (${colorScheme})`, async ({
    page,
    context,
  }) => {
    await mockApi(context, { signedIn: true });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/reportes");
    await expect(page.getByRole("list", { name: t.chart })).toBeVisible();
    await expect(page.getByRole("table")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

    // la lista de un monto, y atrás vuelve al reporte
    await page.getByRole("table").getByRole("link").first().click();
    await expect(page.getByRole("region", { name: t.movements })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.goBack();
    await expect(page.getByRole("table")).toBeVisible();
  });
}
