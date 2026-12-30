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

for (const width of [360, 1280]) {
  test(`CA-10 el detalle es accesible a ${width} px y se llega recargando`, async ({ page }) => {
    await mockApi(page, { signedIn: true });
    await page.setViewportSize({ width, height: 740 });
    await page.goto("/movimientos/i1");
    const detail = page.getByRole("region", { name: texts.movements.detail.label });
    await expect(detail.getByRole("heading", { level: 2 })).toContainText("Compra semanal");
    // en el teléfono el detalle ocupa la pantalla; en ancho, convive con la lista
    await expect(page.getByText("Reembolso")).toBeVisible({ visible: width > 900 });
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

for (const scheme of ["light", "dark"] as const) {
  test(`CA-13 el formulario de transferencia es accesible a 360 px en ${scheme}`, async ({
    page,
  }) => {
    await mockApi(page, { signedIn: true });
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/movimientos");
    await page.getByRole("button", { name: texts.movements.form.create }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: texts.movements.transfer.type }).click();
    await dialog
      .getByRole("combobox", { name: texts.movements.transfer.destination })
      .selectOption("f2");
    await expect(dialog.getByRole("group").filter({ hasText: "Entra en" })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    const overflow = await dialog.evaluate((node) => node.scrollWidth - node.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("al pulsar «+» y «−» el cursor sigue en el monto", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/movimientos");
  await page.getByRole("button", { name: texts.movements.form.create }).click();
  const dialog = page.getByRole("dialog");
  const amount = dialog.getByRole("textbox", { name: texts.movements.form.amount });
  await amount.fill("1500");
  await dialog.getByRole("button", { name: texts.movements.form.add }).click();
  await page.keyboard.type("200");
  await dialog.getByRole("button", { name: texts.movements.form.subtract }).click();
  await page.keyboard.type("100");
  await expect(amount).toBeFocused();
  await expect(amount).toHaveValue("1500+200-100");
});
