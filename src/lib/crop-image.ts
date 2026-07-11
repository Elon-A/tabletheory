import type { Area } from "react-easy-crop";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.addEventListener("load", () => resolve(img));
    img.addEventListener("error", () => reject(new Error("Could not load image.")));
    img.src = src;
  });
}

/** Crop a region to a fixed square (or rect) data URL. */
export async function getCroppedImageDataUrl(
  imageSrc: string,
  pixelCrop: Area,
  options: {
    outputSize?: number;
    mimeType?: "image/jpeg" | "image/png" | "image/webp";
    quality?: number;
  } = {},
): Promise<string> {
  const outputSize = options.outputSize ?? 1200;
  const mimeType = options.mimeType ?? "image/jpeg";
  const quality = options.quality ?? 0.9;

  const image = await loadImage(imageSrc);
  const canvas = document.createElement("canvas");
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported.");

  // Transparent PNG for favicons; white fill for JPEG
  if (mimeType === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outputSize, outputSize);
  }

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    outputSize,
    outputSize,
  );

  return canvas.toDataURL(mimeType, quality);
}
