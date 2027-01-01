import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

const t = texts.proposals;
const title = "Suscripción anual del gimnasio y la piscina del barrio";

for (const [width, colorScheme] of [
  [360, "light"],
  [360, "dark"],
  [1280, "light"],
] as const) {
  test(`propuestas, accesibles y sin desbordes a ${width} px (${colorScheme})`, async ({
    page,
    context,
  }) => {
    await mockApi(context, { signedIn: true });
    // el día 12: lo registrado el día 5 de los tres meses anteriores ya falta
    await page.clock.setFixedTime(new Date(2026, 11, 12, 10));
    await page.route("**/api/families/f1/items?**", (route) => {
      const from = new Date(new URL(route.request().url()).searchParams.get("from") ?? "");
      const day = new Date(from.getFullYear(), from.getMonth(), 5, 12).toISOString();
      const repeated = {
        id: `g${from.getMonth()}`,
        type: "EXPENSE",
        title,
        categoryId: "c1",
        amount: { amount: 19990, currency: "CLP" },
        paymentMethodId: "m1",
        recordedBy: "u1",
        occurredOn: day,
        createdAt: day,
      };
      return route.fulfill({ json: from.getMonth() === 11 ? [] : [repeated] });
    });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/ia");

    const register = page.getByRole("button", { name: t.registerOf(title) });
    await expect(register).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

    await register.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel(texts.movements.form.concept)).toHaveValue(title);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await dialog.getByRole("button", { name: texts.auth.cancel }).click();
    await expect(dialog).toHaveCount(0);
    await expect(register).toBeFocused();
  });
}

for (const [width, colorScheme] of [
  [360, "light"],
  [360, "dark"],
  [1280, "light"],
] as const) {
  test(`revisar presupuestos, accesible y sin desbordes a ${width} px (${colorScheme})`, async ({
    page,
    context,
  }) => {
    await mockApi(context, { signedIn: true });
    await page.clock.setFixedTime(new Date(2026, 11, 12, 10));
    // el mes sin presupuestos y gasto en los tres anteriores
    await page.route("**/api/families/f1/budgets?**", (route) => route.fulfill({ json: [] }));
    await page.route("**/api/families/f1/items?**", (route) => {
      const from = new Date(new URL(route.request().url()).searchParams.get("from") ?? "");
      const day = new Date(from.getFullYear(), from.getMonth(), 1, 12).toISOString();
      const spent = {
        id: `g${from.getMonth()}`,
        type: "EXPENSE",
        title: `Compra de ${from.getMonth()}`,
        categoryId: "c1",
        amount: { amount: 150000, currency: "CLP" },
        recordedBy: "u1",
        occurredOn: day,
        createdAt: day,
      };
      return route.fulfill({ json: from.getMonth() === 11 ? [] : [spent] });
    });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/ia");

    const review = page.getByRole("button", { name: t.plan.reviewOf("diciembre de 2026") });
    await review.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel(t.plan.limitOf("Alimentación"))).toHaveValue("150000");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await dialog.evaluate((one) => one.scrollWidth - one.clientWidth)).toBe(0);
    await dialog.getByRole("button", { name: texts.auth.cancel }).click();
    await expect(dialog).toHaveCount(0);
    await expect(review).toBeFocused();
  });
}

for (const [width, colorScheme] of [
  [360, "light"],
  [360, "dark"],
  [1280, "light"],
] as const) {
  test(`proyección y ordenar categorías, sin fallos a ${width} px (${colorScheme})`, async ({
    page,
    context,
  }) => {
    await mockApi(context, { signedIn: true });
    await page.clock.setFixedTime(new Date(2026, 11, 12, 10));
    const uber = (id: string, categoryId: string, day: number) => {
      const occurredOn = new Date(2026, 11, day, 12).toISOString();
      return {
        id,
        type: "EXPENSE",
        title: "Uber",
        categoryId,
        amount: { amount: 10000, currency: "CLP" },
        recordedBy: "u1",
        occurredOn,
        createdAt: occurredOn,
      };
    };
    // nueve en una categoría y tres fuera; 90.000 gastados el día 12 de un límite de 200.000
    const items = [
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((day) => uber(`h${day}`, "c1", day)),
      ...[10, 11, 12].map((day) => uber(`f${day}`, "c2", day)),
    ];
    await page.route("**/api/families/f1/items?**", (route) => {
      const from = new Date(new URL(route.request().url()).searchParams.get("from") ?? "");
      return route.fulfill({ json: from.getMonth() === 11 ? items : [] });
    });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/ia");

    await expect(page.getByText(/A este ritmo, «Alimentación»/)).toBeVisible();
    const move = page.getByRole("button", { name: t.move.moveOf("Uber") });
    await move.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("checkbox")).toHaveCount(3);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await dialog.evaluate((one) => one.scrollWidth - one.clientWidth)).toBe(0);
    await dialog.getByRole("button", { name: texts.auth.cancel }).click();
    await expect(dialog).toHaveCount(0);
    await expect(move).toBeFocused();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}
