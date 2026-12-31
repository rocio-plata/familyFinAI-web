const MAX_BYTES = 9 * 1024 * 1024;

/**
 * Vuelve a dibujar la imagen como JPEG: respeta su orientación, la reduce y deja fuera los metadatos
 * (ubicación, dispositivo). Falla si el navegador no sabe abrirla.
 */
export async function prepareImage(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const first = await draw(bitmap, 2048, 0.85);
    return first.size <= MAX_BYTES ? first : await draw(bitmap, 1600, 0.75);
  } finally {
    bitmap.close();
  }
}

function draw(bitmap: ImageBitmap, side: number, quality: number) {
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Sin lienzo");
  // lo transparente quedaría negro en JPEG
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Sin imagen"))),
      "image/jpeg",
      quality,
    ),
  );
}
