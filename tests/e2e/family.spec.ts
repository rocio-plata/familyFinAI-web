import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

for (const scheme of ["light", "dark"] as const) {
  test(`selector y alta de familia accesibles a 360 px en ${scheme}`, async ({ page }) => {
    await mockApi(page, { signedIn: true });
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    await page.getByRole("banner").getByRole("button", { name: texts.header.activeFamily }).click();
    await expect(page.getByRole("list", { name: texts.header.families })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const overflow = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: texts.family.create }).click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await overflow()).toBeLessThanOrEqual(0);
  });
}

for (const scheme of ["light", "dark"] as const) {
  test(`«Mi familia» accesible a 360 px en ${scheme}`, async ({ page }) => {
    await mockApi(page, { signedIn: true });
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/familia");
    await expect(page.getByRole("list", { name: texts.family.membersTitle })).toBeVisible();
    await expect(page.getByRole("combobox", { name: texts.family.defaultMethod })).toBeVisible();
    await expect(page.getByRole("button", { name: texts.family.changeCurrency })).toBeVisible();
    await expect(page.getByRole("list", { name: texts.invitations.sentTitle })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
  });
}
