import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const MAX_BYTES = 4 * 1024 * 1024;

function detectImageExt(buffer: Buffer): "jpg" | "png" | "webp" | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}

async function saveDataUrlImage(
  dataUrl: string,
  dirSegments: string[],
  prefix: string,
): Promise<string> {
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/i.exec(
    dataUrl.trim(),
  );
  if (!match) throw new Error("Invalid image data. Use JPEG, PNG, or WebP.");

  const declared = match[1].toLowerCase();
  const buffer = Buffer.from(match[2].replace(/\s/g, ""), "base64");
  if (!buffer.length) throw new Error("Empty image.");
  if (buffer.length > MAX_BYTES) {
    throw new Error("Image is too large (max 4 MB after crop).");
  }

  const detected = detectImageExt(buffer);
  if (!detected) {
    throw new Error("File content is not a valid JPEG, PNG, or WebP image.");
  }
  const declaredNorm = declared === "jpeg" ? "jpg" : declared;
  if (declaredNorm !== detected) {
    throw new Error("Image type does not match file contents.");
  }

  const filename = `${prefix}-${Date.now()}-${randomBytes(4).toString("hex")}.${detected}`;
  const dir = path.join(process.cwd(), "public", ...dirSegments);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, filename), buffer);
  return `/${dirSegments.join("/")}/${filename}`;
}

/**
 * Persist a cropped meal image from a data URL into public/uploads/meals.
 * Returns a public path like /uploads/meals/meal-….jpg
 */
export async function saveMealImageFromDataUrl(dataUrl: string): Promise<string> {
  return saveDataUrlImage(dataUrl, ["uploads", "meals"], "meal");
}

/**
 * Persist a cropped favicon (square PNG recommended) into public/uploads/brand.
 * Returns a public path like /uploads/brand/favicon-….png
 */
export async function saveFaviconFromDataUrl(dataUrl: string): Promise<string> {
  return saveDataUrlImage(dataUrl, ["uploads", "brand"], "favicon");
}
