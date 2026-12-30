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

for (const colorScheme of ["light", "dark"] as const) {
  test(`CA-05 el alta es accesible a 360 px y devuelve el foco (${colorScheme})`, async ({
    page,
  }) => {
    await mockApi(page, { signedIn: true });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/movimientos");
    const create = page.getByRole("button", { name: texts.movements.form.create });
    await create.click();
    const dialog = page.getByRole("dialog");
    await dialog.getByText("Alimentación").click();
    await dialog.getByRole("textbox", { name: texts.movements.form.amount }).fill("1500+200");
    await expect(dialog.getByRole("radio", { name: "Alimentación" })).toBeChecked();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const overflow = await dialog.evaluate((node) => node.scrollWidth - node.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: texts.profile.discard }).click();
    await expect(create).toBeFocused();
  });
}
