import { getAllowedOrigins } from "../security.server";
import { getSettingsMap, setSetting } from "./settings.server";

export type PesapalEnvironment = "sandbox" | "live";

const BASE = {
  sandbox: "https://cybqa.pesapal.com/pesapalv3",
  live: "https://pay.pesapal.com/v3",
} as const;

type TokenCache = { token: string; expiresAt: number; owner: string };
let tokenCache: TokenCache | null = null;

function baseUrl(env: PesapalEnvironment) {
  return BASE[env];
}

export async function getPesapalConfig() {
  const map = await getSettingsMap();
  const environment: PesapalEnvironment =
    map.pesapal_environment === "live" ? "live" : "sandbox";
  return {
    consumerKey: (map.pesapal_consumer_key ?? "").trim(),
    consumerSecret: (map.pesapal_consumer_secret ?? "").trim(),
    environment,
    ipnId: (map.pesapal_ipn_id ?? "").trim(),
    enabled: map.pesapal_enabled === "1",
  };
}

async function requestToken(consumerKey: string, consumerSecret: string, env: PesapalEnvironment) {
  // Token belongs to one key + environment; switching sandbox ↔ live or keys must not reuse it.
  const owner = `${env}:${consumerKey}`;
  if (tokenCache && tokenCache.owner === owner && tokenCache.expiresAt > Date.now() + 30_000) {
    return tokenCache.token;
  }

  const res = await fetch(`${baseUrl(env)}/api/Auth/RequestToken`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      consumer_key: consumerKey,
      consumer_secret: consumerSecret,
    }),
    signal: AbortSignal.timeout(20_000),
  });

  const json = (await res.json().catch(() => ({}))) as {
    token?: string;
    expiryDate?: string;
    error?: { message?: string } | null;
    message?: string;
    status?: string | number;
  };

  if (!res.ok || !json.token) {
    throw new Error(
      json.error?.message || json.message || "Pesapal authentication failed. Check your keys.",
    );
  }

  const expiryMs = json.expiryDate ? Date.parse(json.expiryDate) : Date.now() + 4 * 60_000;
  tokenCache = {
    owner,
    token: json.token,
    expiresAt: Number.isFinite(expiryMs) ? expiryMs : Date.now() + 4 * 60_000,
  };
  return json.token;
}

async function authHeaders(consumerKey: string, consumerSecret: string, env: PesapalEnvironment) {
  const token = await requestToken(consumerKey, consumerSecret, env);
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

function publicAppOrigin(): string {
  const origins = getAllowedOrigins();
  if (origins[0]) return origins[0];
  if (process.env.NODE_ENV !== "production") return "http://localhost:8080";
  throw new Error("Set APP_ORIGIN so Pesapal can register your IPN and return URLs.");
}

export function pesapalIpnUrl(origin?: string) {
  const base = (origin || publicAppOrigin()).replace(/\/$/, "");
  return `${base}/api/v1/payments/pesapal/ipn`;
}

/** Register (or reuse stored) IPN notification_id required by SubmitOrderRequest. */
export async function ensurePesapalIpnId(opts?: { force?: boolean }): Promise<string> {
  const cfg = await getPesapalConfig();
  if (!cfg.consumerKey || !cfg.consumerSecret) {
    throw new Error("Pesapal is not configured. Add consumer key and secret in Settings.");
  }
  if (cfg.ipnId && !opts?.force) return cfg.ipnId;

  const headers = await authHeaders(cfg.consumerKey, cfg.consumerSecret, cfg.environment);
  const ipnUrl = pesapalIpnUrl();

  // Prefer an existing registration for this URL when present
  try {
    const listRes = await fetch(`${baseUrl(cfg.environment)}/api/URLSetup/GetIpnList`, {
      method: "GET",
      headers,
    });
    const listJson = (await listRes.json()) as
      | Array<{ ipn_id?: string; url?: string }>
      | { error?: { message?: string } };
    if (Array.isArray(listJson)) {
      const match = listJson.find((row) => (row.url || "").replace(/\/$/, "") === ipnUrl);
      if (match?.ipn_id) {
        await setSetting("pesapal_ipn_id", match.ipn_id);
        return match.ipn_id;
      }
    }
  } catch {
    // fall through to register
  }

  const res = await fetch(`${baseUrl(cfg.environment)}/api/URLSetup/RegisterIPN`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      url: ipnUrl,
      ipn_notification_type: "GET",
    }),
  });

  const json = (await res.json()) as {
    ipn_id?: string;
    error?: { message?: string } | null;
    message?: string;
  };

  if (!res.ok || !json.ipn_id) {
    throw new Error(
      json.error?.message ||
        json.message ||
        "Could not register Pesapal IPN. Your APP_ORIGIN must be publicly reachable for live payments.",
    );
  }

  await setSetting("pesapal_ipn_id", json.ipn_id);
  return json.ipn_id;
}

function splitName(full?: string) {
  const parts = (full || "Guest").trim().split(/\s+/).filter(Boolean);
  return {
    first_name: parts[0] || "Guest",
    last_name: parts.length > 1 ? parts.slice(1).join(" ") : parts[0] || "Guest",
  };
}

export async function createPesapalCheckout(input: {
  orderNo: string;
  orderId: number;
  total: number;
  currencyCode: string;
  mealTitle: string;
  quantity: number;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  callbackUrl: string;
  cancellationUrl: string;
}) {
  const cfg = await getPesapalConfig();
  if (!cfg.consumerKey || !cfg.consumerSecret) {
    throw new Error("Pesapal is not configured. Add consumer key and secret in Settings.");
  }

  const notificationId = await ensurePesapalIpnId();
  const headers = await authHeaders(cfg.consumerKey, cfg.consumerSecret, cfg.environment);
  const names = splitName(input.customerName);
  const phone = (input.customerPhone || "").trim();
  const email =
    input.customerEmail?.trim() ||
    `order+${input.orderNo.replace(/[^a-zA-Z0-9]/g, "")}@tabletheory.ug`;

  const description = `${input.quantity} × ${input.mealTitle} · ${input.orderNo}`.slice(0, 100);

  const res = await fetch(`${baseUrl(cfg.environment)}/api/Transactions/SubmitOrderRequest`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      id: input.orderNo,
      currency: input.currencyCode.toUpperCase(),
      amount: input.total,
      description,
      callback_url: input.callbackUrl,
      cancellation_url: input.cancellationUrl,
      notification_id: notificationId,
      billing_address: {
        email_address: email,
        phone_number: phone || undefined,
        country_code: "UG",
        first_name: names.first_name,
        last_name: names.last_name,
      },
    }),
  });

  const json = (await res.json()) as {
    order_tracking_id?: string;
    merchant_reference?: string;
    redirect_url?: string;
    error?: { message?: string } | null;
    message?: string;
    status?: string | number;
  };

  if (!res.ok || !json.redirect_url || !json.order_tracking_id) {
    throw new Error(json.error?.message || json.message || "Pesapal did not return a checkout link.");
  }

  return {
    url: json.redirect_url,
    trackingId: json.order_tracking_id,
    merchantReference: json.merchant_reference || input.orderNo,
  };
}

export async function getPesapalTransactionStatus(orderTrackingId: string) {
  const cfg = await getPesapalConfig();
  if (!cfg.consumerKey || !cfg.consumerSecret) {
    throw new Error("Pesapal is not configured.");
  }

  const headers = await authHeaders(cfg.consumerKey, cfg.consumerSecret, cfg.environment);
  const url = new URL(`${baseUrl(cfg.environment)}/api/Transactions/GetTransactionStatus`);
  url.searchParams.set("orderTrackingId", orderTrackingId);

  const res = await fetch(url.toString(), { method: "GET", headers });
  const json = (await res.json()) as {
    payment_method?: string;
    amount?: number;
    currency?: string;
    payment_status_description?: string;
    status_code?: number;
    merchant_reference?: string;
    confirmation_code?: string;
    message?: string;
    error?: { message?: string } | null;
  };

  if (!res.ok) {
    throw new Error(json.error?.message || json.message || "Could not verify Pesapal payment.");
  }

  return json;
}

/** Clear cached bearer token (e.g. after key changes). */
export function clearPesapalTokenCache() {
  tokenCache = null;
}
