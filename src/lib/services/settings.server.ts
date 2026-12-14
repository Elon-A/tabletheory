import type { RowDataPacket } from "mysql2";
import { DEFAULT_TIMEZONE, isValidTimeZone, normalizeHHMM } from "../datetime";
import {
  DEFAULT_BODY_FONT,
  DEFAULT_DISPLAY_FONT,
  isValidBodyFont,
  isValidDisplayFont,
} from "../fonts";
import { execute, queryRows } from "../db.server";
import {
  DEFAULT_LAYOUT,
  DEFAULT_PALETTE,
  isHexColor,
  normalizeHex,
  normalizeStorefrontLayout,
} from "../theme";
import type { AppSettings, OnlinePaymentProvider, PesapalEnvironment } from "../types";

type SettingRow = RowDataPacket & { setting_key: string; setting_value: string };

const DEFAULTS: AppSettings = {
  currencyCode: "UGX",
  currencySymbol: "USh",
  currencyDecimals: 0,
  timezone: DEFAULT_TIMEZONE,
  orderCutoffTime: "10:00",
  acceptingOrders: true,
  merchantCode: "MTN: *165*3# • Code 247813",
  kitchenPhone: "+256 700 000 000",
  whatsappPhone: "+256 700 000 000",
  siteName: "Table Theory",
  codMaxQuantity: 1,
  requireCallForCodNew: true,
  notifyWhatsappEnabled: false,
  notifyEmailEnabled: false,
  notifyOnNewOrder: true,
  notifyCustomerWhatsapp: true,
  notifyTeamWhatsapp: true,
  notifyTeamEmail: true,
  whatsappMode: "webhook",
  whatsappWebhookUrl: "",
  whatsappApiToken: "",
  emailMode: "webhook",
  emailWebhookUrl: "",
  senderApiToken: "",
  notifyTeamTelegram: false,
  telegramBotToken: "",
  telegramChatId: "",
  emailFrom: "orders@tabletheory.ug",
  teamNotifyEmail: "",
  teamNotifyWhatsapp: "",
  whatsappTemplateCustomer:
    "Hi {{name}}, your Table Theory order {{orderNo}} is received. Total: {{total}}. We will confirm delivery shortly. Track: {{trackUrl}}",
  whatsappTemplateTeam:
    "New order {{orderNo}} — {{name}} ({{phone}}) · {{payment}} · {{total}} · {{meal}}",
  emailTemplateSubject: "New Table Theory order {{orderNo}}",
  emailTemplateBody:
    "New order {{orderNo}}\nCustomer: {{name}}\nPhone: {{phone}}\nPayment: {{payment}}\nTotal: {{total}}\nMeal: {{meal}}\nAddress: {{address}}",
  onlinePaymentProvider: "none",
  onlinePaymentsReady: false,
  flutterwaveEnabled: false,
  flutterwavePublicKey: "",
  flutterwaveSecretConfigured: false,
  pesapalEnabled: false,
  pesapalConsumerKey: "",
  pesapalSecretConfigured: false,
  pesapalEnvironment: "sandbox",
  pesapalIpnConfigured: false,
  googleAuthEnabled: false,
  googleClientId: "",
  googleSecretConfigured: false,
  googleAuthReady: false,
  facebookAuthEnabled: false,
  instagramAuthEnabled: false,
  facebookAppId: "",
  facebookSecretConfigured: false,
  facebookAuthReady: false,
  instagramAuthReady: false,
  googleMapsBrowserKey: "",
  instagramUrl: "https://www.instagram.com/",
  faviconUrl: "",
  displayFont: DEFAULT_DISPLAY_FONT,
  bodyFont: DEFAULT_BODY_FONT,
  storefrontLayout: DEFAULT_LAYOUT,
  themeBackground: DEFAULT_PALETTE.background,
  themeForeground: DEFAULT_PALETTE.foreground,
  themePrimary: DEFAULT_PALETTE.primary,
  themeSurface: DEFAULT_PALETTE.surface,
  themeAccent: DEFAULT_PALETTE.accent,
};

export async function getSettingsMap(): Promise<Record<string, string>> {
  const rows = await queryRows<SettingRow>(`SELECT setting_key, setting_value FROM settings`);
  return Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
}

function flag(map: Record<string, string>, key: string, fallback: boolean) {
  if (map[key] === undefined) return fallback;
  return map[key] === "1";
}

function normalizeEmailMode(raw: string | undefined): AppSettings["emailMode"] {
  if (raw === "sender" || raw === "log_only" || raw === "webhook") return raw;
  return DEFAULTS.emailMode;
}

export async function getAppSettings(): Promise<AppSettings> {
  const map = await getSettingsMap();
  const settings: AppSettings = {
    currencyCode: map.currency_code ?? DEFAULTS.currencyCode,
    currencySymbol: map.currency_symbol ?? DEFAULTS.currencySymbol,
    currencyDecimals: Number(map.currency_decimals ?? DEFAULTS.currencyDecimals),
    timezone: (() => {
      const raw = (map.timezone ?? DEFAULTS.timezone).trim();
      return isValidTimeZone(raw) ? raw : DEFAULTS.timezone;
    })(),
    orderCutoffTime: normalizeHHMM(map.order_cutoff_time ?? DEFAULTS.orderCutoffTime),
    acceptingOrders: flag(map, "accepting_orders", DEFAULTS.acceptingOrders),
    merchantCode: map.merchant_code ?? DEFAULTS.merchantCode,
    kitchenPhone: map.kitchen_phone ?? DEFAULTS.kitchenPhone,
    whatsappPhone: map.whatsapp_phone ?? DEFAULTS.whatsappPhone,
    siteName: map.site_name ?? DEFAULTS.siteName,
    codMaxQuantity: Math.max(
      1,
      Math.min(20, Number(map.cod_max_quantity ?? DEFAULTS.codMaxQuantity) || DEFAULTS.codMaxQuantity),
    ),
    requireCallForCodNew: flag(map, "require_call_for_cod_new", DEFAULTS.requireCallForCodNew),
    notifyWhatsappEnabled: flag(map, "notify_whatsapp_enabled", DEFAULTS.notifyWhatsappEnabled),
    notifyEmailEnabled: flag(map, "notify_email_enabled", DEFAULTS.notifyEmailEnabled),
    notifyOnNewOrder: flag(map, "notify_on_new_order", DEFAULTS.notifyOnNewOrder),
    notifyCustomerWhatsapp: flag(map, "notify_customer_whatsapp", DEFAULTS.notifyCustomerWhatsapp),
    notifyTeamWhatsapp: flag(map, "notify_team_whatsapp", DEFAULTS.notifyTeamWhatsapp),
    notifyTeamEmail: flag(map, "notify_team_email", DEFAULTS.notifyTeamEmail),
    whatsappMode: (map.whatsapp_mode as AppSettings["whatsappMode"]) || DEFAULTS.whatsappMode,
    whatsappWebhookUrl: map.whatsapp_webhook_url ?? "",
    whatsappApiToken: map.whatsapp_api_token ?? "",
    emailMode: normalizeEmailMode(map.email_mode),
    emailWebhookUrl: map.email_webhook_url ?? "",
    senderApiToken: map.sender_api_token ?? "",
    notifyTeamTelegram: flag(map, "notify_team_telegram", DEFAULTS.notifyTeamTelegram),
    telegramBotToken: (map.telegram_bot_token ?? "").trim(),
    telegramChatId: (map.telegram_chat_id ?? "").trim(),
    emailFrom: map.email_from ?? DEFAULTS.emailFrom,
    teamNotifyEmail: map.team_notify_email ?? "",
    teamNotifyWhatsapp: map.team_notify_whatsapp ?? "",
    whatsappTemplateCustomer:
      map.whatsapp_template_customer ?? DEFAULTS.whatsappTemplateCustomer,
    whatsappTemplateTeam: map.whatsapp_template_team ?? DEFAULTS.whatsappTemplateTeam,
    emailTemplateSubject: map.email_template_subject ?? DEFAULTS.emailTemplateSubject,
    emailTemplateBody: map.email_template_body ?? DEFAULTS.emailTemplateBody,
    flutterwaveEnabled: flag(
      map,
      "flutterwave_enabled",
      flag(map, "stripe_enabled", DEFAULTS.flutterwaveEnabled),
    ),
    flutterwavePublicKey:
      map.flutterwave_public_key || map.stripe_publishable_key || "",
    flutterwaveSecretConfigured: Boolean(
      (map.flutterwave_secret_key ?? map.stripe_secret_key ?? "").trim(),
    ),
    pesapalEnabled: flag(map, "pesapal_enabled", DEFAULTS.pesapalEnabled),
    pesapalConsumerKey: (map.pesapal_consumer_key ?? "").trim(),
    pesapalSecretConfigured: Boolean((map.pesapal_consumer_secret ?? "").trim()),
    pesapalEnvironment:
      map.pesapal_environment === "live" ? "live" : ("sandbox" as PesapalEnvironment),
    pesapalIpnConfigured: Boolean((map.pesapal_ipn_id ?? "").trim()),
    onlinePaymentProvider: "none",
    onlinePaymentsReady: false,
    googleAuthEnabled: flag(map, "google_auth_enabled", DEFAULTS.googleAuthEnabled),
    googleClientId: map.google_client_id ?? "",
    googleSecretConfigured: Boolean((map.google_client_secret ?? "").trim()),
    googleAuthReady: false,
    facebookAuthEnabled: flag(map, "facebook_auth_enabled", DEFAULTS.facebookAuthEnabled),
    instagramAuthEnabled: flag(map, "instagram_auth_enabled", DEFAULTS.instagramAuthEnabled),
    facebookAppId: map.facebook_app_id ?? "",
    facebookSecretConfigured: Boolean((map.facebook_app_secret ?? "").trim()),
    facebookAuthReady: false,
    instagramAuthReady: false,
    googleMapsBrowserKey: map.google_maps_browser_key ?? "",
    instagramUrl: map.instagram_url ?? DEFAULTS.instagramUrl,
    faviconUrl: (map.favicon_url ?? DEFAULTS.faviconUrl).trim(),
    displayFont: (() => {
      const raw = (map.display_font ?? DEFAULTS.displayFont).trim();
      return isValidDisplayFont(raw) ? raw : DEFAULTS.displayFont;
    })(),
    bodyFont: (() => {
      const raw = (map.body_font ?? DEFAULTS.bodyFont).trim();
      return isValidBodyFont(raw) ? raw : DEFAULTS.bodyFont;
    })(),
    storefrontLayout: normalizeStorefrontLayout(map.storefront_layout),
    themeBackground: normalizeHex(map.theme_background ?? "", DEFAULTS.themeBackground),
    themeForeground: normalizeHex(map.theme_foreground ?? "", DEFAULTS.themeForeground),
    themePrimary: normalizeHex(map.theme_primary ?? "", DEFAULTS.themePrimary),
    themeSurface: normalizeHex(map.theme_surface ?? "", DEFAULTS.themeSurface),
    themeAccent: normalizeHex(map.theme_accent ?? "", DEFAULTS.themeAccent),
  };
  const googleClientId = settings.googleClientId.trim();
  const facebookAppId = settings.facebookAppId.trim();
  settings.googleAuthReady =
    settings.googleAuthEnabled && settings.googleSecretConfigured && Boolean(googleClientId);
  settings.facebookAuthReady =
    settings.facebookAuthEnabled &&
    settings.facebookSecretConfigured &&
    Boolean(facebookAppId);
  settings.instagramAuthReady =
    settings.instagramAuthEnabled &&
    settings.facebookSecretConfigured &&
    Boolean(facebookAppId);

  const rawProvider = (map.online_payment_provider ?? "").trim().toLowerCase();
  let provider: OnlinePaymentProvider =
    rawProvider === "flutterwave" || rawProvider === "pesapal" || rawProvider === "none"
      ? (rawProvider as OnlinePaymentProvider)
      : "none";
  // Legacy: Flutterwave was on before the provider selector existed
  if (!rawProvider && settings.flutterwaveEnabled) provider = "flutterwave";
  settings.onlinePaymentProvider = provider;

  const flwReady = settings.flutterwaveEnabled && settings.flutterwaveSecretConfigured;
  const pesapalReady =
    settings.pesapalEnabled &&
    settings.pesapalSecretConfigured &&
    Boolean(settings.pesapalConsumerKey);
  settings.onlinePaymentsReady =
    (provider === "flutterwave" && flwReady) || (provider === "pesapal" && pesapalReady);

  return settings;
}

export async function setSetting(key: string, value: string) {
  await execute(
    `INSERT INTO settings (setting_key, setting_value) VALUES (:key, :value)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    { key, value },
  );
}

export type SettingsPatch = Partial<{
  currencyCode: string;
  currencySymbol: string;
  currencyDecimals: number;
  timezone: string;
  orderCutoffTime: string;
  acceptingOrders: boolean;
  merchantCode: string;
  kitchenPhone: string;
  whatsappPhone: string;
  siteName: string;
  codMaxQuantity: number;
  requireCallForCodNew: boolean;
  notifyWhatsappEnabled: boolean;
  notifyEmailEnabled: boolean;
  notifyOnNewOrder: boolean;
  notifyCustomerWhatsapp: boolean;
  notifyTeamWhatsapp: boolean;
  notifyTeamEmail: boolean;
  whatsappMode: "webhook" | "log_only";
  whatsappWebhookUrl: string;
  whatsappApiToken: string;
  emailMode: "webhook" | "sender" | "log_only";
  emailWebhookUrl: string;
  /** Set only when updating; empty leaves existing token unchanged */
  senderApiToken: string;
  notifyTeamTelegram: boolean;
  /** Set only when updating; empty leaves existing token unchanged */
  telegramBotToken: string;
  telegramChatId: string;
  emailFrom: string;
  teamNotifyEmail: string;
  teamNotifyWhatsapp: string;
  whatsappTemplateCustomer: string;
  whatsappTemplateTeam: string;
  emailTemplateSubject: string;
  emailTemplateBody: string;
  onlinePaymentProvider: OnlinePaymentProvider;
  flutterwaveEnabled: boolean;
  flutterwavePublicKey: string;
  /** Set only when updating; empty string leaves existing secret unchanged */
  flutterwaveSecretKey: string;
  pesapalEnabled: boolean;
  pesapalConsumerKey: string;
  /** Set only when updating; empty leaves existing secret unchanged */
  pesapalConsumerSecret: string;
  pesapalEnvironment: PesapalEnvironment;
  googleAuthEnabled: boolean;
  googleClientId: string;
  /** Set only when updating; empty leaves existing secret unchanged */
  googleClientSecret: string;
  facebookAuthEnabled: boolean;
  instagramAuthEnabled: boolean;
  facebookAppId: string;
  /** Set only when updating; empty leaves existing secret unchanged */
  facebookAppSecret: string;
  googleMapsBrowserKey: string;
  instagramUrl: string;
  faviconUrl: string;
  displayFont: string;
  bodyFont: string;
  storefrontLayout: AppSettings["storefrontLayout"];
  themeBackground: string;
  themeForeground: string;
  themePrimary: string;
  themeSurface: string;
  themeAccent: string;
}>;

export async function updateAppSettings(patch: SettingsPatch) {
  const pairs: [string, string][] = [];
  const bool = (v: boolean) => (v ? "1" : "0");

  if (patch.currencyCode !== undefined) pairs.push(["currency_code", patch.currencyCode]);
  if (patch.currencySymbol !== undefined) pairs.push(["currency_symbol", patch.currencySymbol]);
  if (patch.currencyDecimals !== undefined)
    pairs.push(["currency_decimals", String(patch.currencyDecimals)]);
  if (patch.timezone !== undefined) {
    const tz = patch.timezone.trim();
    if (!isValidTimeZone(tz)) throw new Error("Invalid timezone.");
    pairs.push(["timezone", tz]);
  }
  if (patch.orderCutoffTime !== undefined) {
    pairs.push(["order_cutoff_time", normalizeHHMM(patch.orderCutoffTime)]);
  }
  if (patch.acceptingOrders !== undefined)
    pairs.push(["accepting_orders", bool(patch.acceptingOrders)]);
  if (patch.merchantCode !== undefined) pairs.push(["merchant_code", patch.merchantCode]);
  if (patch.kitchenPhone !== undefined) pairs.push(["kitchen_phone", patch.kitchenPhone]);
  if (patch.whatsappPhone !== undefined) pairs.push(["whatsapp_phone", patch.whatsappPhone]);
  if (patch.siteName !== undefined) pairs.push(["site_name", patch.siteName]);
  if (patch.codMaxQuantity !== undefined)
    pairs.push(["cod_max_quantity", String(Math.max(1, Math.min(20, Math.floor(patch.codMaxQuantity))))]);
  if (patch.requireCallForCodNew !== undefined)
    pairs.push(["require_call_for_cod_new", bool(patch.requireCallForCodNew)]);
  if (patch.notifyWhatsappEnabled !== undefined)
    pairs.push(["notify_whatsapp_enabled", bool(patch.notifyWhatsappEnabled)]);
  if (patch.notifyEmailEnabled !== undefined)
    pairs.push(["notify_email_enabled", bool(patch.notifyEmailEnabled)]);
  if (patch.notifyOnNewOrder !== undefined)
    pairs.push(["notify_on_new_order", bool(patch.notifyOnNewOrder)]);
  if (patch.notifyCustomerWhatsapp !== undefined)
    pairs.push(["notify_customer_whatsapp", bool(patch.notifyCustomerWhatsapp)]);
  if (patch.notifyTeamWhatsapp !== undefined)
    pairs.push(["notify_team_whatsapp", bool(patch.notifyTeamWhatsapp)]);
  if (patch.notifyTeamEmail !== undefined)
    pairs.push(["notify_team_email", bool(patch.notifyTeamEmail)]);
  if (patch.whatsappMode !== undefined) pairs.push(["whatsapp_mode", patch.whatsappMode]);
  if (patch.whatsappWebhookUrl !== undefined) {
    const url = patch.whatsappWebhookUrl.trim();
    if (url) {
      const { assertSafeWebhookUrl } = await import("../security.server");
      assertSafeWebhookUrl(url, "WhatsApp webhook");
    }
    pairs.push(["whatsapp_webhook_url", url]);
  }
  if (patch.whatsappApiToken !== undefined)
    pairs.push(["whatsapp_api_token", patch.whatsappApiToken]);
  if (patch.emailMode !== undefined) pairs.push(["email_mode", patch.emailMode]);
  if (patch.emailWebhookUrl !== undefined) {
    const url = patch.emailWebhookUrl.trim();
    if (url) {
      const { assertSafeWebhookUrl } = await import("../security.server");
      assertSafeWebhookUrl(url, "Email webhook");
    }
    pairs.push(["email_webhook_url", url]);
  }
  if (patch.senderApiToken !== undefined && patch.senderApiToken.trim()) {
    const token = patch.senderApiToken
      .trim()
      .replace(/^Bearer\s+/i, "")
      .trim()
      .replace(/^["']|["']$/g, "");
    pairs.push(["sender_api_token", token]);
    // Saving a Sender.net token implies that transport — avoid staying on empty webhook mode
    if (patch.emailMode === undefined) {
      pairs.push(["email_mode", "sender"]);
    }
  }
  if (patch.notifyTeamTelegram !== undefined)
    pairs.push(["notify_team_telegram", bool(patch.notifyTeamTelegram)]);
  if (patch.telegramBotToken !== undefined && patch.telegramBotToken.trim())
    pairs.push(["telegram_bot_token", patch.telegramBotToken.trim()]);
  if (patch.telegramChatId !== undefined)
    pairs.push(["telegram_chat_id", patch.telegramChatId.trim()]);
  if (patch.emailFrom !== undefined) pairs.push(["email_from", patch.emailFrom]);
  if (patch.teamNotifyEmail !== undefined)
    pairs.push(["team_notify_email", patch.teamNotifyEmail]);
  if (patch.teamNotifyWhatsapp !== undefined)
    pairs.push(["team_notify_whatsapp", patch.teamNotifyWhatsapp]);
  if (patch.whatsappTemplateCustomer !== undefined)
    pairs.push(["whatsapp_template_customer", patch.whatsappTemplateCustomer]);
  if (patch.whatsappTemplateTeam !== undefined)
    pairs.push(["whatsapp_template_team", patch.whatsappTemplateTeam]);
  if (patch.emailTemplateSubject !== undefined)
    pairs.push(["email_template_subject", patch.emailTemplateSubject]);
  if (patch.emailTemplateBody !== undefined)
    pairs.push(["email_template_body", patch.emailTemplateBody]);
  if (patch.onlinePaymentProvider !== undefined) {
    const p = patch.onlinePaymentProvider;
    if (p !== "none" && p !== "flutterwave" && p !== "pesapal") {
      throw new Error("Invalid online payment provider.");
    }
    pairs.push(["online_payment_provider", p]);
  }
  if (patch.flutterwaveEnabled !== undefined)
    pairs.push(["flutterwave_enabled", bool(patch.flutterwaveEnabled)]);
  if (patch.flutterwavePublicKey !== undefined)
    pairs.push(["flutterwave_public_key", patch.flutterwavePublicKey.trim()]);
  if (patch.flutterwaveSecretKey !== undefined && patch.flutterwaveSecretKey.trim()) {
    pairs.push(["flutterwave_secret_key", patch.flutterwaveSecretKey.trim()]);
  }
  if (patch.pesapalEnabled !== undefined)
    pairs.push(["pesapal_enabled", bool(patch.pesapalEnabled)]);
  if (patch.pesapalConsumerKey !== undefined)
    pairs.push(["pesapal_consumer_key", patch.pesapalConsumerKey.trim()]);
  if (patch.pesapalConsumerSecret !== undefined && patch.pesapalConsumerSecret.trim()) {
    pairs.push(["pesapal_consumer_secret", patch.pesapalConsumerSecret.trim()]);
    // Keys changed — force re-auth / allow IPN re-register on next checkout
    const { clearPesapalTokenCache } = await import("./pesapal.server");
    clearPesapalTokenCache();
  }
  if (patch.pesapalEnvironment !== undefined) {
    const env = patch.pesapalEnvironment === "live" ? "live" : "sandbox";
    pairs.push(["pesapal_environment", env]);
    // Environment switch invalidates prior IPN id
    pairs.push(["pesapal_ipn_id", ""]);
    const { clearPesapalTokenCache } = await import("./pesapal.server");
    clearPesapalTokenCache();
  }
  if (patch.googleAuthEnabled !== undefined)
    pairs.push(["google_auth_enabled", bool(patch.googleAuthEnabled)]);
  if (patch.googleClientId !== undefined)
    pairs.push(["google_client_id", patch.googleClientId.trim()]);
  if (patch.googleClientSecret !== undefined && patch.googleClientSecret.trim()) {
    pairs.push(["google_client_secret", patch.googleClientSecret.trim()]);
  }
  if (patch.facebookAuthEnabled !== undefined)
    pairs.push(["facebook_auth_enabled", bool(patch.facebookAuthEnabled)]);
  if (patch.instagramAuthEnabled !== undefined)
    pairs.push(["instagram_auth_enabled", bool(patch.instagramAuthEnabled)]);
  if (patch.facebookAppId !== undefined)
    pairs.push(["facebook_app_id", patch.facebookAppId.trim()]);
  if (patch.facebookAppSecret !== undefined && patch.facebookAppSecret.trim()) {
    pairs.push(["facebook_app_secret", patch.facebookAppSecret.trim()]);
  }
  if (patch.googleMapsBrowserKey !== undefined)
    pairs.push(["google_maps_browser_key", patch.googleMapsBrowserKey.trim()]);
  if (patch.instagramUrl !== undefined) pairs.push(["instagram_url", patch.instagramUrl.trim()]);
  if (patch.faviconUrl !== undefined) pairs.push(["favicon_url", patch.faviconUrl.trim()]);
  if (patch.displayFont !== undefined) {
    const id = patch.displayFont.trim();
    if (!isValidDisplayFont(id)) throw new Error("Invalid display font.");
    pairs.push(["display_font", id]);
  }
  if (patch.bodyFont !== undefined) {
    const id = patch.bodyFont.trim();
    if (!isValidBodyFont(id)) throw new Error("Invalid body font.");
    pairs.push(["body_font", id]);
  }
  if (patch.storefrontLayout !== undefined) {
    pairs.push(["storefront_layout", normalizeStorefrontLayout(patch.storefrontLayout)]);
  }
  const colorPatch = (key: string, value: string | undefined, fallback: string, label: string) => {
    if (value === undefined) return;
    const trimmed = value.trim();
    if (!isHexColor(trimmed) && !/^[0-9a-fA-F]{6}$/.test(trimmed)) {
      throw new Error(`Invalid ${label} color. Use a hex like #F9F7F2.`);
    }
    pairs.push([key, normalizeHex(trimmed, fallback)]);
  };
  colorPatch("theme_background", patch.themeBackground, DEFAULTS.themeBackground, "background");
  colorPatch("theme_foreground", patch.themeForeground, DEFAULTS.themeForeground, "foreground");
  colorPatch("theme_primary", patch.themePrimary, DEFAULTS.themePrimary, "primary");
  colorPatch("theme_surface", patch.themeSurface, DEFAULTS.themeSurface, "surface");
  colorPatch("theme_accent", patch.themeAccent, DEFAULTS.themeAccent, "accent");

  for (const [k, v] of pairs) await setSetting(k, v);
  return getAppSettings();
}
