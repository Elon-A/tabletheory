import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import process from "node:process";

let loaded = false;

/** Load .env into process.env when running under Vite/Node (idempotent). */
export function loadEnvFile() {
  if (loaded) return;
  loaded = true;
  const candidates = [resolve(process.cwd(), ".env"), resolve(process.cwd(), "..", ".env")];
  for (const envPath of candidates) {
    if (!existsSync(envPath)) continue;
    for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      const val = trimmed.slice(eq + 1).trim();
      if (process.env[key] === undefined) process.env[key] = val;
    }
    break;
  }
}
