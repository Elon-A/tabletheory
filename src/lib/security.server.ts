import { loadEnvFile } from "./env.server";
import type { AppSettings } from "./types";

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function getSessionSecret(): string {
  loadEnvFile();
  const secret = (process.env.SESSION_SECRET ?? "").trim();
  const isProd = process.env.NODE_ENV === "production";

  if (secret.length >= 32) return secret;

  if (isProd) {
    throw new Error(
      "SESSION_SECRET must be set to a random string of at least 32 characters in production.",
    );
  }

  // Dev-only fallback — never used when NODE_ENV=production
  console.warn(
    "[security] SESSION_SECRET is missing or shorter than 32 chars; using a dev-only fallback.",
  );
  return (secret || "table-theory-dev-secret").padEnd(32, "x");
}

export function assertPasswordStrength(password: string) {
  const trimmed = password ?? "";
  if (trimmed.length < 8) {
    throw new Error("Password must be at least 8 characters.");
  }
  if (trimmed.length > 100) {
    throw new Error("Password is too long.");
  }
}

/** Strip ops secrets before returning settings to unauthenticated / storefront clients. */
export function toPublicSettings(settings: AppSettings): AppSettings {
  return {
    ...settings,
    whatsappApiToken: "",
    whatsappWebhookUrl: "",
    emailWebhookUrl: "",
    teamNotifyEmail: "",
    teamNotifyWhatsapp: "",
    whatsappTemplateCustomer: "",
    whatsappTemplateTeam: "",
    emailTemplateSubject: "",
    emailTemplateBody: "",
    emailFrom: "",
    notifyWhatsappEnabled: false,
    notifyEmailEnabled: false,
    notifyOnNewOrder: false,
    notifyCustomerWhatsapp: false,
    notifyTeamWhatsapp: false,
    notifyTeamEmail: false,
  };
}

/** Admin DTO: never echo stored secrets; expose configured flags instead. */
export function toAdminSettings(settings: AppSettings): AppSettings & {
  whatsappApiTokenConfigured: boolean;
} {
  return {
    ...settings,
    whatsappApiToken: "",
    whatsappApiTokenConfigured: Boolean(settings.whatsappApiToken?.trim()),
  };
}

export function getAllowedOrigins(): string[] {
  loadEnvFile();
  const raw = [process.env.APP_ORIGIN ?? "", process.env.ALLOWED_ORIGINS ?? ""]
    .join(",")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
  return [...new Set(raw)];
}

export function assertAllowedCheckoutOrigin(origin: string) {
  const clean = origin.trim().replace(/\/$/, "");
  if (!clean) throw new Error("Missing checkout origin for online payment.");
  let parsed: URL;
  try {
    parsed = new URL(clean);
  } catch {
    throw new Error("Invalid checkout origin.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Invalid checkout origin.");
  }
  const host = parsed.hostname;
  if (process.env.NODE_ENV !== "production" && (host === "localhost" || host === "127.0.0.1")) {
    return `${parsed.protocol}//${parsed.host}`;
  }
  const allowed = getAllowedOrigins();
  const candidate = `${parsed.protocol}//${parsed.host}`;
  if (allowed.length === 0) {
    throw new Error(
      "Configure APP_ORIGIN (or ALLOWED_ORIGINS) before accepting online payments.",
    );
  }
  if (!allowed.includes(candidate)) {
    throw new Error("Checkout origin is not allowed.");
  }
  return candidate;
}

export function assertRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  message = "Too many attempts. Please try again later.",
) {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  bucket.count += 1;
  if (bucket.count > limit) {
    const err = new Error(message);
    (err as Error & { status?: number }).status = 429;
    throw err;
  }
}

export function clientKeyFromHeaders(headers: Headers | undefined, fallback: string) {
  if (!headers) return fallback;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = headers.get("x-real-ip")?.trim();
  return forwarded || realIp || fallback;
}

export function corsOriginForRequest(request: Request): string | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const allowed = getAllowedOrigins();
  if (allowed.length === 0) return null;
  const clean = origin.replace(/\/$/, "");
  return allowed.includes(clean) ? origin : null;
}
