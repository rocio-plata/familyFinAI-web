import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

const t = texts.budgets;

for (const colorScheme of ["light", "dark"] as const) {
  test(`presupuestos sin fallos de accesibilidad ni desbordes a 360 px (${colorScheme})`, async ({
    page,
    context,
  }) => {
    await mockApi(context, { signedIn: true });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/presupuestos");
    await expect(page.getByRole("list", { name: t.list })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

    await page.getByRole("button", { name: t.create }).click();
    await expect(page.getByRole("combobox", { name: t.category })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByRole("button", { name: t.create })).toBeFocused();
  });
}
