import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

const t = texts.ai;

for (const colorScheme of ["light", "dark"] as const) {
  test(`IA y la revisión, sin fallos de accesibilidad ni desbordes a 360 px (${colorScheme})`, async ({
    page,
    context,
  }) => {
    await mockApi(context, { signedIn: true });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/ia");
    await expect(page.getByRole("list", { name: t.pending })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);

    // la revisión de una pendiente; al cerrarla sigue pendiente
    await page.getByRole("list", { name: t.pending }).getByRole("link").click();
    const dialog = page.getByRole("dialog", { name: t.review.title });
    await expect(dialog.getByText(t.review.badge)).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await dialog.getByRole("button", { name: t.review.close }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("list", { name: t.pending })).toBeVisible();
  });
}

test("la transferencia sugerida se revisa sin fallos de accesibilidad ni desbordes a 360 px", async ({
  page,
  context,
}) => {
  await mockApi(context, { signedIn: true });
  // sobre la API simulada: una pendiente que es transferencia a la otra familia
  await page.route("**/api/families/f1/suggestions", (route) =>
    route.fulfill({
      json: [
        {
          id: "s2",
          source: "TEXT",
          type: "EXPENSE",
          amount: { amount: 50000, currency: "CLP" },
          categoryId: null,
          tagId: null,
          occurredOn: "2026-01-15T12:00:00Z",
          title: "Arriendo",
          rawInput: "pasé 50 mil a Familia Dos",
          confidence: 0.9,
          expiresAt: "2030-01-01T03:00:00Z",
          transfer: { direction: "OUT", counterpartFamilyId: "f2", issue: null },
        },
      ],
    }),
  );
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/ia");
  await page.getByRole("link", { name: t.transferTo("Familia Dos") }).click();

  const dialog = page.getByRole("dialog", { name: t.review.title });
  await expect(
    dialog.getByRole("group", { name: texts.movements.transfer.into("Familia Dos") }),
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  expect(await dialog.evaluate((one) => one.scrollWidth - one.clientWidth)).toBe(0);
});

for (const width of [360, 1280]) {
  test(`lo destacado del mes, accesible y sin desbordes a ${width} px`, async ({
    page,
    context,
  }) => {
    await mockApi(context, { signedIn: true });
    // un gasto de este mes, para que haya qué destacar con la fecha de hoy
    await page.route("**/api/families/f1/items?**", (route) =>
      route.fulfill({
        json: [
          {
            id: "i1",
            type: "EXPENSE",
            amount: { amount: 250000, currency: "CLP" },
            categoryId: "c1",
            title: "Arriendo del departamento con un concepto bastante largo",
            recordedBy: "u1",
            occurredOn: new Date().toISOString(),
            createdAt: new Date().toISOString(),
          },
        ],
      }),
    );
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/ia");
    const section = page.getByRole("region", { name: t.highlights.title });
    await expect(section.getByRole("link")).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    const box = await section.boundingBox();
    const form = await page.getByLabel(t.text).boundingBox();
    // en ancho, al lado del registro; en estrecho, encima
    if (width > 1100) expect(box?.x).toBeGreaterThan((form?.x ?? 0) + (form?.width ?? 0));
    else expect(box?.y).toBeLessThan(form?.y ?? 0);
  });
}
