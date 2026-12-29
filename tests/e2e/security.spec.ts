import { expect, test } from "@playwright/test";
import { mockApi } from "./api-mock";

test("las cabeceras de seguridad se envían y la web funciona con ellas", async ({ page }) => {
  const blocked: string[] = [];
  page.on("console", (message) => {
    if (/Content.Security.Policy/i.test(message.text())) blocked.push(message.text());
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      console.error(`Content-Security-Policy ${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  await mockApi(page);

  const response = await page.goto("/iniciar-sesion");
  expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(response?.headers()["x-frame-options"]).toBe("DENY");

  await page.getByLabel("Correo").fill("ana@example.com");
  await page.getByLabel("Contraseña", { exact: true }).fill("secreta12");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page.getByRole("navigation").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  expect(blocked).toEqual([]);
});
