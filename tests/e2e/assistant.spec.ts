import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

const t = texts.assistant;

for (const [width, colorScheme] of [
  [360, "light"],
  [360, "dark"],
  [1280, "light"],
] as const) {
  test(`Asistente, accesible y sin desbordes a ${width} px (${colorScheme})`, async ({
    page,
    context,
  }) => {
    await mockApi(context, { signedIn: true });
    await page.route("**/api/families/f1/assistant/questions", (route) =>
      route.fulfill({
        json: {
          answer: "Este mes llevan $412.300 en gastos, sobre todo en supermercado.",
          facts: [
            {
              label: "Supermercado y despensa del mes, con una etiqueta bastante larga",
              amount: { amount: 90000, currency: "CLP" },
              limit: { amount: 100000, currency: "CLP" },
              percentage: 90,
            },
          ],
          usage: { limit: 30, used: 2, remaining: 28, resetsAt: "2030-01-01T03:00:00Z" },
        },
      }),
    );
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/ia/asistente");
    await expect(page.getByRole("button", { name: t.examples[0] })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.getByRole("button", { name: t.examples[0] }).click();
    await page.getByRole("button", { name: t.send, exact: true }).click();
    await expect(page.getByRole("log").getByRole("listitem")).toBeVisible();
    await expect(page.getByRole("button", { name: t.restart })).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
