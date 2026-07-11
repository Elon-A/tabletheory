import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { loadEnvFile } from "../env.server";

function stateSecret() {
  loadEnvFile();
  const secret = process.env.SESSION_SECRET ?? "";
  return (secret || "table-theory-dev-secret").padEnd(32, "x");
}

function signState(payload: string) {
  return createHmac("sha256", stateSecret()).update(payload).digest("hex");
}

function sanitizeReturnTo(path: string) {
  if (!path.startsWith("/") || path.startsWith("//")) return "/account";
  if (path.length > 200) return "/account";
  return path;
}

export function buildOAuthState(returnTo: string) {
  const nonce = randomBytes(16).toString("hex");
  const safeReturn = sanitizeReturnTo(returnTo);
  const payload = `${nonce}.${Date.now()}.${encodeURIComponent(safeReturn)}`;
  return `${payload}.${signState(payload)}`;
}

export function parseOAuthState(state: string): { returnTo: string } | null {
  const parts = state.split(".");
  if (parts.length < 4) return null;
  const sig = parts.pop()!;
  const payload = parts.join(".");
  const expected = signState(payload);
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  const [nonce, ts, encodedReturn] = payload.split(".");
  if (!nonce || !ts || encodedReturn === undefined) return null;
  const age = Date.now() - Number(ts);
  if (!Number.isFinite(age) || age < 0 || age > 15 * 60 * 1000) return null;
  return { returnTo: sanitizeReturnTo(decodeURIComponent(encodedReturn)) };
}
