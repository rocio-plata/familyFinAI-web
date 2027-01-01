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

const t = texts.family;

for (const scheme of ["light", "dark"] as const) {
  test(`cambiar el nombre y eliminar la familia, accesibles a 360 px en ${scheme}`, async ({
    page,
  }) => {
    await mockApi(page, { signedIn: true });
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/familia");
    const accessible = async () => {
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(0);
    };
    await page.getByRole("button", { name: t.rename }).click();
    await accessible();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: t.delete }).click();
    await expect(page.getByText(t.irreversible)).toBeVisible();
    await accessible();
    await page.getByRole("button", { name: t.deleteContinue }).click();
    const confirm = page.getByRole("button", { name: t.deleteConfirm });
    await expect(confirm).toBeDisabled();
    await accessible();
    await page.getByRole("dialog").getByRole("textbox").fill("Familia Uno");
    await expect(confirm).toBeEnabled();
    await accessible();
  });
}

test("Escape y atrás cierran cualquiera de los pasos sin eliminar", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  let deletions = 0;
  await page.route("**/api/families/f1/deletion", (route) => {
    deletions += 1;
    return route.fulfill({ status: 204 });
  });
  // desde «Inicio», para que «atrás» tenga a dónde ir
  await page.goto("/");
  await page.getByRole("link", { name: t.mine }).click();
  const dialog = page.getByRole("dialog");
  for (const step of ["risks", "name"]) {
    for (const leave of [() => page.keyboard.press("Escape"), () => page.goBack()]) {
      await page.getByRole("button", { name: t.delete }).click();
      await page.getByRole("button", { name: t.deleteContinue }).waitFor();
      if (step === "name") await page.getByRole("button", { name: t.deleteContinue }).click();
      await leave();
      await expect(dialog).toBeHidden();
      await expect(page).toHaveURL(/\/familia$/);
    }
  }
  expect(deletions).toBe(0);
});

test("elimina la familia con el teclado y termina en «Inicio» con el aviso", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  let gone = false;
  await page.route("**/api/families/f1/deletion", (route) => {
    gone = true;
    return route.fulfill({ status: 204 });
  });
  await page.route("**/api/me/families", (route) =>
    gone
      ? route.fulfill({ json: [{ familyId: "f2", name: "Familia Dos", role: "MEMBER" }] })
      : route.fallback(),
  );
  await page.goto("/familia");
  await page.getByRole("button", { name: t.delete }).press("Enter");
  await page.getByRole("button", { name: t.deleteContinue }).press("Enter");
  await expect(page.getByRole("dialog").getByRole("textbox")).toBeFocused();
  await page.keyboard.type("Familia Uno");
  await page.keyboard.press("Enter");
  await expect(page.getByText(texts.header.familyDeleted("Familia Uno"))).toBeVisible();
  await expect(page).toHaveURL(/\/(\?.*)?$/);
  await expect(page.getByText(texts.header.familyGone)).toBeHidden();
});
