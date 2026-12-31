import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { texts } from "../../src/shared/i18n/es";
import { mockApi } from "./api-mock";

const t = texts.ai.receiptForm;

/** Un JPEG de 3000×1000 con metadatos: girado 90° (orientación 6) y una descripción reconocible. */
async function photo(page: Page) {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 3000;
    canvas.height = 1000;
    canvas.getContext("2d")?.fillRect(0, 0, 1500, 500);
    return canvas.toDataURL("image/jpeg").split(",")[1] as string;
  });
  const jpeg = Buffer.from(base64, "base64");
  const note = Buffer.from("UBICACION-SECRETA\0");
  // TIFF: dos entradas (orientación y descripción) y el texto detrás
  const tiff = Buffer.alloc(8 + 2 + 2 * 12 + 4);
  tiff.write("II*\0", 0);
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(2, 8);
  tiff.writeUInt16LE(0x010e, 10);
  tiff.writeUInt16LE(2, 12);
  tiff.writeUInt32LE(note.length, 14);
  tiff.writeUInt32LE(tiff.length, 18);
  tiff.writeUInt16LE(0x0112, 22);
  tiff.writeUInt16LE(3, 24);
  tiff.writeUInt32LE(1, 26);
  tiff.writeUInt16LE(6, 30);
  const exif = Buffer.concat([Buffer.from("Exif\0\0"), tiff, note]);
  const marker = Buffer.from([0xff, 0xe1, 0, 0]);
  marker.writeUInt16BE(exif.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), marker, exif, jpeg.subarray(2)]);
}

test("la boleta se ve, y se envía girada, reducida y sin metadatos", async ({ page, context }) => {
  const blocked: string[] = [];
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      console.error(`Content-Security-Policy ${event.violatedDirective}`);
    });
    // el cuerpo con archivos no se puede leer desde fuera: se mira antes de enviarlo
    const send = window.fetch;
    window.fetch = async (input, init) => {
      if (init?.body instanceof FormData) {
        const file = init.body.get("file") as File;
        const bytes = new Uint8Array(await file.arrayBuffer());
        const image = await createImageBitmap(file);
        Object.assign(window, {
          sent: {
            name: file.name,
            type: file.type,
            width: image.width,
            height: image.height,
            text: new TextDecoder("latin1").decode(bytes),
          },
        });
      }
      return send(input, init);
    };
  });
  page.on("console", (message) => {
    if (message.text().startsWith("Content-Security-Policy")) blocked.push(message.text());
  });
  await mockApi(context, { signedIn: true });
  await page.goto("/ia");

  const file = await photo(page);
  expect(file.toString("latin1")).toContain("UBICACION-SECRETA");
  await page
    .getByLabel(t.choose)
    .setInputFiles({ name: "IMG_casa.jpg", mimeType: "image/jpeg", buffer: file });
  const preview = page.getByRole("img", { name: t.preview });
  await expect(preview).toBeVisible();
  // la política de contenido deja ver la imagen
  await expect
    .poll(() => preview.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);

  await page.getByRole("button", { name: t.send }).click();
  const sent = await page.waitForFunction(() => (window as { sent?: unknown }).sent);
  expect(await sent.jsonValue()).toMatchObject({
    name: "receipt.jpg",
    type: "image/jpeg",
    width: 683,
    height: 2048,
  });
  const { text } = (await sent.jsonValue()) as { text: string };
  // nada del original; Safari escribe además su bloque técnico (tamaño), sin datos de la foto
  expect(text).not.toContain("UBICACION-SECRETA");
  expect(blocked).toEqual([]);
});

for (const [width, colorScheme] of [
  [360, "light"],
  [1280, "dark"],
] as const) {
  test(`la revisión con la foto, accesible y sin desbordes a ${width} px`, async ({
    page,
    context,
  }) => {
    await mockApi(context, { signedIn: true });
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/ia");
    const file = await photo(page);
    await page
      .getByLabel(t.choose)
      .setInputFiles({ name: "a.jpg", mimeType: "image/jpeg", buffer: file });
    await page.getByRole("button", { name: t.send }).click();

    const dialog = page.getByRole("dialog", { name: texts.ai.review.title });
    const zoom = dialog.getByRole("button", { name: t.zoom });
    await expect(zoom).toBeVisible();
    const box = await zoom.boundingBox();
    const concept = await dialog.getByLabel(texts.movements.form.concept).boundingBox();
    // en ancho, al lado; en estrecho, encima
    if (width > 900) expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThan(concept?.x ?? 0);
    else expect(box?.y).toBeLessThan(concept?.y ?? 0);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    await zoom.click();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await dialog.evaluate((one) => one.scrollWidth - one.clientWidth)).toBe(0);
  });
}
