import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { families, mockApi } from "./api-mock";

const t = texts.header;
const [uno, dos] = families as [(typeof families)[number], (typeof families)[number]];
const current = (page: Page, name: string) =>
  page.getByRole("button", { name: new RegExp(`^${t.activeFamily}\\s*${name}`) });
const list = (page: Page) => page.getByRole("list", { name: t.families });

test("CA-02 y CA-04 la familia elegida se conserva al recargar y atrás cierra el selector", async ({
  page,
  context,
}) => {
  await mockApi(context, { signedIn: true });
  await page.goto("/movimientos");
  await page.getByRole("link", { name: texts.sections.reports }).click();

  await current(page, uno.name).click();
  await page.goBack();
  await expect(list(page)).toBeHidden();
  await expect(page).toHaveURL(/\/reportes$/);

  await current(page, uno.name).click();
  await list(page)
    .getByRole("button", { name: new RegExp(`^${dos.name}`) })
    .click();
  await page.reload();
  await expect(current(page, dos.name)).toBeVisible();

  const other = await context.newPage();
  await other.goto("/");
  await expect(current(other, uno.name)).toBeVisible();

  // con el selector cerrado, atrás vuelve a navegar
  await page.goBack();
  await expect(page).toHaveURL(/\/movimientos$/);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`selector sin fallos de accesibilidad ni desbordes a 360 px (${colorScheme})`, async ({
    page,
  }) => {
    await mockApi(page, { signedIn: true });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    await current(page, uno.name).click();
    await expect(list(page)).toBeVisible();

    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("CA-05 y CA-06 campana, avatar y menú sin fallos de accesibilidad", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("link", { name: t.unread(3) }).click();
  await expect(page.getByRole("list", { name: texts.notifications.title })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  const avatar = page.getByRole("button", { name: t.profile });
  await expect(avatar).toHaveText("A");
  await avatar.click();
  await page.getByRole("link", { name: t.profileLink }).click();
  await expect(page).toHaveURL(/\/perfil$/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.profileLink);
});

test("CA-08 editar el nombre con teclado, con descarte al ir atrás y accesible", async ({
  page,
}) => {
  await mockApi(page, { signedIn: true });
  await page.route("**/api/me/display-name", (route) =>
    route.fulfill({ json: { displayName: "Berta" } }),
  );
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  await page.getByRole("button", { name: t.profile }).click();
  await page.getByRole("link", { name: t.profileLink }).click();

  const edit = page.getByRole("button", { name: texts.profile.editName });
  const name = page.getByRole("textbox", { name: texts.auth.displayName });
  await edit.click();
  await name.fill("Berta");
  await page.goBack();
  await expect(page.getByRole("heading", { name: texts.profile.discardTitle })).toBeVisible();
  await expect(page).toHaveURL(/\/perfil$/);
  await page.keyboard.press("Escape");
  await expect(name).toHaveValue("Berta");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await name.press("Enter");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(edit).toBeFocused();
  await expect(page.getByRole("button", { name: t.profile })).toHaveText("B");
});

test("CA-09 cambiar la contraseña a 360 px, accesible y con aviso", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.route("**/api/me/password", (route) => route.fulfill({ status: 204 }));
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/perfil");
  await page.getByRole("button", { name: texts.profile.changePassword }).click();
  await page.locator("dialog input").nth(0).fill("anterior-123");
  await page.locator("dialog input").nth(1).fill("nueva-clave-456");
  await page.locator("dialog input").nth(2).fill("nueva-clave-456");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);

  await page.locator("dialog input").nth(2).press("Enter");
  await expect(page.getByText(texts.profile.passwordChanged)).toBeVisible();
});

test("CA-11 cerrar en todos los dispositivos saca también a las demás pestañas", async ({
  page,
  context,
}) => {
  await mockApi(context, { signedIn: true });
  await page.goto("/perfil");
  const other = await context.newPage();
  await other.goto("/reportes");
  await expect(other.getByRole("heading", { level: 1 })).toHaveText(texts.sections.reports);

  await page.getByRole("button", { name: texts.profile.logoutAll }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole("button", { name: texts.profile.logoutAllConfirm }).click();

  for (const tab of [page, other]) {
    await expect(tab.getByRole("heading", { level: 1 })).toHaveText(texts.auth.loginTitle);
    expect(await tab.evaluate(() => sessionStorage.length + localStorage.length)).toBe(0);
  }
});
