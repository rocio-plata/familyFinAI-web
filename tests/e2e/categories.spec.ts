import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { categories, mockApi } from "./api-mock";

const t = texts.categories;
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("CA-05 recargar y atrás conservan la categoría abierta", async ({ page }) => {
  await mockApi(page, { signedIn: true });
  await page.goto("/categorias");
  const detail = page.getByRole("region", { name: t.detailLabel });
  await page.getByRole("link", { name: /Alimentación/ }).click();
  await expect(detail).toBeVisible();
  await page.reload();
  await expect(detail.getByRole("heading", { name: "Alimentación" })).toBeVisible();
  // en ancho, la lista sigue al lado
  await expect(page.getByRole("link", { name: /Casa/ })).toBeVisible();
  await page.goBack();
  await expect(detail).toBeHidden();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`categorías accesibles y sin desbordes, en ancho y a 360 px (${colorScheme})`, async ({
    page,
  }) => {
    await mockApi(page, { signedIn: true });
    await page.emulateMedia({ colorScheme });
    for (const width of [1280, 360]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/categorias");
      await page.getByText(`${t.archivedTitle} (1)`).click();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.getByRole("link", { name: /Alimentación/ }).click();
      await expect(page.getByRole("region", { name: t.detailLabel })).toBeVisible();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
    }
    // en estrecho se ve una cosa cada vez
    await expect(page.getByRole("link", { name: /Casa/ })).toBeHidden();
    await page.getByRole("link", { name: t.back }).click();
    await expect(page.getByRole("link", { name: /Casa/ })).toBeVisible();
  });
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`CA-07 formulario de categoría accesible a 360 px y con teclado (${colorScheme})`, async ({
    page,
  }) => {
    await mockApi(page, { signedIn: true });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/categorias");
    const create = page.getByRole("button", { name: t.create });
    await create.click();
    await page.getByRole("textbox", { name: t.name }).fill("Viajes");
    // las flechas recorren las opciones de un grupo
    await page.getByRole("radio", { name: t.noIcon }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("radio", { name: "Carrito de compras" })).toBeChecked();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await overflow(page)).toBeLessThanOrEqual(0);

    await page.getByRole("button", { name: texts.auth.cancel }).click();
    await page.getByRole("button", { name: texts.profile.discard }).click();
    await expect(create).toBeFocused();
  });
}

test("CA-10 la confirmación de eliminar es accesible a 360 px y devuelve el foco", async ({
  page,
}) => {
  await mockApi(page, { signedIn: true });
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto("/categorias/c1");
  const remove = page.getByRole("button", { name: t.delete });
  await remove.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(remove).toBeFocused();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`CA-12 etiquetas accesibles y sin desbordes a 360 px (${colorScheme})`, async ({ page }) => {
    await mockApi(page, { signedIn: true });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/categorias/c1");
    await expect(page.getByRole("textbox", { name: t.addTag })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await overflow(page)).toBeLessThanOrEqual(0);

    const rename = page.getByRole("button", { name: t.renameTag("Supermercado") });
    await rename.click();
    await expect(page.getByRole("textbox", { name: t.tagName })).toHaveValue("Supermercado");
    await page.keyboard.press("Escape");
    await expect(rename).toBeFocused();
  });
}

/** API que recuerda el orden guardado, para comprobarlo al recargar. */
async function mockOrder(page: Page) {
  await mockApi(page, { signedIn: true });
  let list = categories;
  await page.route("**/api/families/f1/categories**", async (route) => {
    if (route.request().method() !== "PUT") return route.fulfill({ json: list });
    const { orderedCategoryIds } = route.request().postDataJSON() as {
      orderedCategoryIds: string[];
    };
    list = list.map((item) => {
      const at = orderedCategoryIds.indexOf(item.id);
      return { ...item, displayOrder: at < 0 ? item.displayOrder + 10 : at };
    });
    return route.fulfill({ status: 204 });
  });
}

const rows = (page: Page) =>
  page.getByRole("list", { name: t.reorderLabel }).locator("li > strong");

test("CA-11 arrastrar desde el asa cambia el orden y se conserva al recargar", async ({ page }) => {
  await mockOrder(page);
  await page.goto("/categorias");
  await page.getByRole("button", { name: t.reorder }).click();
  await expect(rows(page)).toHaveText(["Alimentación", "Casa"]);

  const handle = page.getByRole("list", { name: t.reorderLabel }).locator("li > span").first();
  const from = await handle.boundingBox();
  if (!from) throw new Error("sin asa");
  const [x, y] = [from.x + from.width / 2, from.y + from.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 90, { steps: 8 });
  await page.mouse.up();

  await expect(rows(page)).toHaveText(["Casa", "Alimentación"]);
  await page.reload();
  await expect(page.getByRole("link", { name: /Casa|Alimentación/ })).toHaveText([
    /Casa/,
    /Alimentación/,
  ]);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`CA-11 reordenar con teclado, accesible a 360 px (${colorScheme})`, async ({ page }) => {
    await mockOrder(page);
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto("/categorias");
    await page.getByRole("button", { name: t.reorder }).click();
    const down = page.getByRole("button", { name: t.moveDown("Alimentación") });
    await down.focus();
    await page.keyboard.press("Enter");
    await expect(rows(page)).toHaveText(["Casa", "Alimentación"]);
    await expect(down).toBeFocused();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
}
