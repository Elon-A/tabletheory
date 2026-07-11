import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = new Set(["jpeg", "jpg", "png", "webp"]);

async function saveDataUrlImage(
  dataUrl: string,
  dirSegments: string[],
  prefix: string,
): Promise<string> {
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/i.exec(
    dataUrl.trim(),
  );
  if (!match) throw new Error("Invalid image data. Use JPEG, PNG, or WebP.");

  const kind = match[1].toLowerCase();
  if (!ALLOWED.has(kind)) throw new Error("Unsupported image type.");

  const buffer = Buffer.from(match[2].replace(/\s/g, ""), "base64");
  if (!buffer.length) throw new Error("Empty image.");
  if (buffer.length > MAX_BYTES) {
    throw new Error("Image is too large (max 4 MB after crop).");
  }

  const ext = kind === "jpeg" || kind === "jpg" ? "jpg" : kind;
  const filename = `${prefix}-${Date.now()}-${randomBytes(4).toString("hex")}.${ext}`;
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
