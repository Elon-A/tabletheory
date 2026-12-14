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
    senderApiToken: "",
    senderApiTokenConfigured: false,
    notifyTeamTelegram: false,
    telegramBotToken: "",
    telegramBotTokenConfigured: false,
    telegramChatId: "",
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
    // Never expose payment / gateway credentials on the public storefront
    pesapalConsumerKey: "",
    pesapalSecretConfigured: false,
    pesapalIpnConfigured: false,
    flutterwavePublicKey: "",
    flutterwaveSecretConfigured: false,
    // Browser Maps key stays public by design (restrict by HTTP referrer in Google Cloud)
  };
}

/** Admin DTO: never echo stored secrets; expose configured flags instead. */
export function toAdminSettings(settings: AppSettings): AppSettings & {
  whatsappApiTokenConfigured: boolean;
  senderApiTokenConfigured: boolean;
  telegramBotTokenConfigured: boolean;
} {
  return {
    ...settings,
    whatsappApiToken: "",
    senderApiToken: "",
    telegramBotToken: "",
    telegramBotTokenConfigured: Boolean(settings.telegramBotToken?.trim()),
    whatsappApiTokenConfigured: Boolean(settings.whatsappApiToken?.trim()),
    senderApiTokenConfigured: Boolean(settings.senderApiToken?.trim()),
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

/** Allowlist APP_ORIGIN / ALLOWED_ORIGINS for checkout return URLs and OAuth redirect bases. */
export function assertAllowedAppOrigin(origin: string, purpose = "request") {
  const clean = origin.trim().replace(/\/$/, "");
  if (!clean) throw new Error(`Missing origin for ${purpose}.`);
  let parsed: URL;
  try {
    parsed = new URL(clean);
  } catch {
    throw new Error(`Invalid origin for ${purpose}.`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Invalid origin for ${purpose}.`);
  }
  const host = parsed.hostname;
  if (process.env.NODE_ENV !== "production" && (host === "localhost" || host === "127.0.0.1")) {
    return `${parsed.protocol}//${parsed.host}`;
  }
  const allowed = getAllowedOrigins();
  const candidate = `${parsed.protocol}//${parsed.host}`;
  if (allowed.length === 0) {
    throw new Error(
      `Configure APP_ORIGIN (or ALLOWED_ORIGINS) before accepting ${purpose}.`,
    );
  }
  if (!allowed.includes(candidate)) {
    throw new Error(`Origin is not allowed for ${purpose}.`);
  }
  return candidate;
}

export function assertAllowedCheckoutOrigin(origin: string) {
  return assertAllowedAppOrigin(origin, "online payment");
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

/**
 * Client IP for rate limits. Only trusts X-Forwarded-For / X-Real-IP when TRUST_PROXY=1
 * (set this behind a reverse proxy that strips client-supplied forwarding headers).
 */
export function clientKeyFromHeaders(headers: Headers | undefined, fallback: string) {
  if (!headers) return fallback;
  loadEnvFile();
  const trustProxy =
    process.env.TRUST_PROXY === "1" ||
    process.env.TRUST_PROXY === "true" ||
    process.env.TRUST_PROXY === "yes";
  if (!trustProxy) return fallback;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = headers.get("x-real-ip")?.trim();
  return forwarded || realIp || fallback;
}

/** Best-effort client key inside TanStack server functions. */
export async function clientKeyFromServer(fallback = "local") {
  try {
    const { getRequestIP, getRequestHeaders } = await import("@tanstack/react-start/server");
    loadEnvFile();
    const trustProxy =
      process.env.TRUST_PROXY === "1" ||
      process.env.TRUST_PROXY === "true" ||
      process.env.TRUST_PROXY === "yes";
    if (trustProxy) {
      const ip = getRequestIP({ xForwardedFor: true });
      if (ip) return ip;
      return clientKeyFromHeaders(getRequestHeaders(), fallback);
    }
    const ip = getRequestIP({ xForwardedFor: false });
    return ip || fallback;
  } catch {
    return fallback;
  }
}

const PRIVATE_HOST_RE =
  /^(localhost|127\.0\.0\.1|::1|0\.0\.0\.0|\[::1\])$/i;
const PRIVATE_IPV4_RE =
  /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/;

/** Block SSRF to localhost / private networks for admin-configured webhooks. */
export function assertSafeWebhookUrl(raw: string, label = "Webhook") {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error(`${label} URL is empty.`);
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error(`${label} URL is invalid.`);
  }
  const isProd = process.env.NODE_ENV === "production";
  if (url.protocol !== "https:") {
    if (!(url.protocol === "http:" && !isProd)) {
      throw new Error(`${label} URL must use HTTPS.`);
    }
  }
  const host = url.hostname.toLowerCase();
  if (PRIVATE_HOST_RE.test(host) || host.endsWith(".local") || host.endsWith(".internal")) {
    if (isProd) throw new Error(`${label} URL host is not allowed.`);
  }
  if (PRIVATE_IPV4_RE.test(host) || host === "169.254.169.254") {
    throw new Error(`${label} URL host is not allowed.`);
  }
  if (url.username || url.password) {
    throw new Error(`${label} URL must not include credentials.`);
  }
  return url.toString();
}

export function corsOriginForRequest(request: Request): string | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const allowed = getAllowedOrigins();
  if (allowed.length === 0) return null;
  const clean = origin.replace(/\/$/, "");
  return allowed.includes(clean) ? origin : null;
}
