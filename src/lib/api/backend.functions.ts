import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  canConfigureNotifications,
  canManageCustomerLocks,
  canManageStaffAccounts,
  clearAuthSession,
  createAuthSession,
  getAuthUser,
  requireAdmin,
  requireAuth,
  requireManagerOrAdmin,
  requireRider,
  requireStaffOrAdmin,
  toPortalDesk,
} from "../auth.server";
import {
  clearCustomerSession,
  createCustomerSession,
  getCustomerAuthUser,
  requireCustomerAuth,
} from "../customer-auth.server";
import { getAnalytics } from "../services/analytics.server";
import {
  authenticateCustomer,
  changeCustomerPassword,
  getCustomerProfile,
  registerCustomerAccount,
  setCustomerPasswordIfMissing,
  updateCustomerProfile,
} from "../services/customer-account.server";
import {
  buildGoogleAuthUrl,
  completeGoogleOAuth,
} from "../services/google-oauth.server";
import {
  buildFacebookAuthUrl,
  buildInstagramAuthUrl,
  completeFacebookOAuth,
  completeInstagramOAuth,
} from "../services/meta-oauth.server";
import {
  createFeedback,
  getCustomerDetail,
  listCustomers,
  listFeedback,
  setCustomerRestrictions,
  updateCustomer,
} from "../services/customers.server";
import {
  listAllMeals,
  listThisWeekMeals,
  listUpcomingMeals,
  softDeleteMeal,
  upsertMeal,
} from "../services/meals.server";
import { saveMealImageFromDataUrl, saveFaviconFromDataUrl } from "../services/uploads.server";
import { CMS_FIELDS, getCmsMap, upsertCmsContent } from "../services/cms.server";
import { sanitizeCmsHtml } from "../sanitize-html";
import {
  listNotifications,
  sendTestNotification,
} from "../services/notifications.server";
import {
  addOrderStaffNote,
  claimOrderForStaff,
  listOrders,
  listOrderStaffNotes,
  logOrderCall,
  markOrderPaymentReceived,
  placeCateringEnquiry,
  placeDailyOrder,
  releaseOrderClaim,
  updateCateringEnquiry,
  updateCateringStatus,
  updateOrderStatus,
  confirmFlutterwaveCheckout,
  confirmPesapalCheckout,
  listCateringEnquiries,
} from "../services/orders.server";
import {
  assignRiderToOrder,
  ensureDeliveryColumns,
  getCustomerOrderTracking,
  listCustomerOrders,
  listDeliveryOrders,
  listRiderBoard,
  listRiders,
  markOrderPickedUp,
  riderAcceptOrder,
  riderMarkDelivered,
  toTrackingPayload,
  updateRiderLocation,
} from "../services/delivery.server";
import {
  createDeliveryLocation,
  deleteDeliveryLocation,
  listDeliveryLocations,
  updateDeliveryLocation,
} from "../services/locations.server";
import {
  createPromotion,
  listPromotions,
  setPromotionActive,
  validatePromoForCheckout,
} from "../services/promos.server";
import { getAppSettings, updateAppSettings } from "../services/settings.server";
import {
  assertRateLimit,
  clientKeyFromHeaders,
  clientKeyFromServer,
  toAdminSettings,
  toPublicSettings,
} from "../security.server";
import {
  adminResetPassword,
  authenticateStaff,
  changeOwnPassword,
  createStaffMember,
  listStaff,
  setStaffActive,
  updateOwnProfile,
} from "../services/staff.server";

function userPayload(user: {
  userId?: number;
  id?: number;
  name: string;
  email: string;
  role: "admin" | "manager" | "staff" | "kitchen" | "rider";
}) {
  const id = user.userId ?? user.id!;
  return {
    id,
    name: user.name,
    email: user.email,
    role: user.role,
    portalRole: toPortalDesk(user.role),
    permissions: {
      manageCustomerLocks: canManageCustomerLocks(user.role),
      configureNotifications: canConfigureNotifications(user.role),
      manageStaff: canManageStaffAccounts(user.role),
      isAdmin: user.role === "admin",
      isManager: user.role === "manager" || user.role === "admin",
    },
  };
}

// ——— Public ———

export const fetchSettings = createServerFn({ method: "GET" }).handler(async () => {
  return toPublicSettings(await getAppSettings());
});

/** Full settings for admin UI (secrets never echoed — only “configured” flags). */
export const fetchAdminSettings = createServerFn({ method: "GET" }).handler(async () => {
  await requireManagerOrAdmin();
  return toAdminSettings(await getAppSettings());
});

export const fetchPublicMeals = createServerFn({ method: "GET" }).handler(async () => {
  const [meals, settings, cms] = await Promise.all([
    listUpcomingMeals(7),
    getAppSettings(),
    getCmsMap("home"),
  ]);
  return { meals, settings: toPublicSettings(settings), cms };
});

export const fetchWeekMenu = createServerFn({ method: "GET" }).handler(async () => {
  const [meals, settings, cms, home] = await Promise.all([
    listThisWeekMeals(),
    getAppSettings(),
    getCmsMap("menu"),
    getCmsMap("home"),
  ]);
  return {
    meals,
    settings: toPublicSettings(settings),
    cms: { ...home, ...cms },
  };
});

export const fetchLegalPage = createServerFn({ method: "GET" })
  .inputValidator(z.object({ page: z.enum(["terms", "privacy"]) }))
  .handler(async ({ data }) => {
    const [settings, cms] = await Promise.all([getAppSettings(), getCmsMap(data.page)]);
    const home = await getCmsMap("home");
    return {
      settings: toPublicSettings(settings),
      cms,
      footerTagline: home["home.footer_tagline"] ?? "",
    };
  });

export const fetchPublicCms = createServerFn({ method: "GET" })
  .inputValidator(z.object({ group: z.enum(["home", "terms", "privacy", "catering", "menu"]) }))
  .handler(async ({ data }) => getCmsMap(data.group));

export const fetchCmsContent = createServerFn({ method: "GET" }).handler(async () => {
  await requireManagerOrAdmin();
  const map = await getCmsMap();
  return {
    fields: CMS_FIELDS.map((f) => ({
      key: f.key,
      group: f.group,
      label: f.label,
      multiline: f.multiline,
      html: Boolean(f.html),
      seo: Boolean(f.seo),
      hint: f.hint ?? "",
      value: map[f.key] ?? f.defaultValue,
    })),
  };
});

export const saveCmsContent = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      entries: z.record(z.string(), z.string().max(100_000)),
    }),
  )
  .handler(async ({ data }) => {
    await requireManagerOrAdmin();
    const cleaned: Record<string, string> = {};
    const byKey = new Map(CMS_FIELDS.map((f) => [f.key, f]));
    for (const [key, raw] of Object.entries(data.entries)) {
      const meta = byKey.get(key);
      if (!meta) continue;
      cleaned[key] = meta.html ? sanitizeCmsHtml(raw) : raw;
    }
    const map = await upsertCmsContent(cleaned);
    return {
      fields: CMS_FIELDS.map((f) => ({
        key: f.key,
        group: f.group,
        label: f.label,
        multiline: f.multiline,
        html: Boolean(f.html),
        seo: Boolean(f.seo),
        hint: f.hint ?? "",
        value: map[f.key] ?? f.defaultValue,
      })),
    };
  });

export const createOrder = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      mealId: z.number().int().positive(),
      quantity: z.number().int().min(1).max(20),
      payment: z.enum(["momo", "cod", "card"]),
      locationId: z.number().int().positive(),
      addressDetail: z.string().min(3).max(200),
      phone: z.string().min(7).max(32),
      email: z.string().email().max(160).optional().or(z.literal("")),
      customerName: z.string().max(120).optional(),
      promoCode: z.string().max(40).optional(),
      notes: z.string().max(500).optional(),
      checkoutOrigin: z.string().max(300).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("order");
    assertRateLimit(`create-order:${ip}`, 20, 15 * 60_000, "Too many orders. Please wait a moment.");
    assertRateLimit(
      `create-order-phone:${data.phone.replace(/\s+/g, "")}`,
      8,
      60 * 60_000,
      "Too many orders from this phone. Please try later.",
    );
    return placeDailyOrder({
      ...data,
      email: data.email?.trim() || undefined,
      notes: data.notes?.trim() || undefined,
    });
  });

export const createCatering = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      contactName: z.string().min(2).max(80),
      organisation: z.string().max(120).optional(),
      phone: z.string().min(7).max(32),
      email: z.string().email().max(160).optional().or(z.literal("")),
      eventDate: z.string().min(4),
      eventLocation: z.string().max(255).optional(),
      guests: z.number().int().min(10).max(500),
      notes: z.string().max(500).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("catering");
    assertRateLimit(`create-catering:${ip}`, 10, 60 * 60_000, "Too many catering enquiries.");
    return placeCateringEnquiry({
      ...data,
      email: data.email?.trim() || undefined,
      eventLocation: data.eventLocation?.trim() || undefined,
    });
  });

export const previewPromo = createServerFn({ method: "POST" })
  .inputValidator(z.object({ code: z.string().min(1).max(40), subtotal: z.number().nonnegative() }))
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("promo");
    assertRateLimit(`preview-promo:${ip}`, 40, 15 * 60_000);
    return validatePromoForCheckout(data.code, data.subtotal);
  });

export const submitFeedback = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      mealId: z.number().int().positive().nullable().optional(),
      mealTitle: z.string().min(1),
      rating: z.number().int().min(1).max(5),
      comment: z.string().min(2).max(1000),
      customerName: z.string().max(120).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("feedback");
    assertRateLimit(`submit-feedback:${ip}`, 15, 60 * 60_000, "Too many feedback submissions.");
    await createFeedback(data);
    return { ok: true };
  });

// ——— Auth ———

export const loginStaff = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      email: z.string().email(),
      password: z.string().min(1).max(100),
    }),
  )
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("staff-login");
    assertRateLimit(`staff-login:${ip}`, 30, 15 * 60_000);
    assertRateLimit(`staff-login:${ip}:${data.email.toLowerCase()}`, 10, 15 * 60_000);
    const user = await authenticateStaff(data.email, data.password);
    if (!user) throw new Error("Invalid email or password.");
    await createAuthSession({
      userId: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });
    return userPayload({ ...user, userId: user.id });
  });

export const logoutStaff = createServerFn({ method: "POST" }).handler(async () => {
  await clearAuthSession();
  return { ok: true };
});

export const requestStaffPasswordReset = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email: z.string().email().max(160) }))
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("pwd-reset-staff");
    assertRateLimit(`pwd-reset-staff:${ip}`, 10, 60 * 60_000);
    assertRateLimit(`pwd-reset-staff:${data.email.toLowerCase()}`, 5, 60 * 60_000);
    const { requestPasswordReset } = await import("../services/password-reset.server");
    return requestPasswordReset("staff", data.email);
  });

export const confirmStaffPasswordReset = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      token: z.string().min(32).max(200),
      newPassword: z.string().min(8).max(100),
    }),
  )
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("pwd-reset-staff-confirm");
    assertRateLimit(`pwd-reset-staff-confirm:${ip}`, 20, 60 * 60_000);
    const { resetPasswordWithToken } = await import("../services/password-reset.server");
    return resetPasswordWithToken({
      audience: "staff",
      token: data.token,
      newPassword: data.newPassword,
    });
  });

export const getCurrentUser = createServerFn({ method: "GET" }).handler(async () => {
  const user = await getAuthUser();
  if (!user) return null;
  return userPayload(user);
});

export const changePassword = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      currentPassword: z.string().min(1).max(100),
      newPassword: z.string().min(8).max(100),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireAuth();
    return changeOwnPassword(user.userId, data.currentPassword, data.newPassword);
  });

export const updateStaffProfile = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name: z.string().min(2).max(120) }))
  .handler(async ({ data }) => {
    const user = await requireAuth();
    const updated = await updateOwnProfile(user.userId, data.name);
    if (!updated) throw new Error("Could not update profile.");
    await createAuthSession({
      userId: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
    });
    return userPayload({ ...updated, userId: updated.id });
  });

// ——— Customer accounts ———

export const registerCustomer = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      name: z.string().min(2).max(120),
      phone: z.string().min(7).max(32),
      email: z.string().email().max(160).optional().or(z.literal("")),
      password: z.string().min(8).max(100),
      claimOrderNo: z.string().max(40).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("customer-register");
    assertRateLimit(`customer-register:${ip}`, 20, 60 * 60_000);
    assertRateLimit(`customer-register:${data.phone}`, 8, 60 * 60_000);
    const user = await registerCustomerAccount({
      name: data.name,
      phone: data.phone,
      email: data.email?.trim() || undefined,
      password: data.password,
      claimOrderNo: data.claimOrderNo,
    });
    await createCustomerSession(user);
    const profile = await getCustomerProfile(user.customerId);
    return profile!;
  });

export const loginCustomer = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      identifier: z.string().min(3).max(160),
      password: z.string().min(1).max(100),
    }),
  )
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("customer-login");
    assertRateLimit(`customer-login:${ip}`, 40, 15 * 60_000);
    assertRateLimit(`customer-login:${ip}:${data.identifier.toLowerCase()}`, 10, 15 * 60_000);
    const user = await authenticateCustomer(data.identifier, data.password);
    if (!user) throw new Error("Invalid phone/email or password.");
    await createCustomerSession(user);
    const profile = await getCustomerProfile(user.customerId);
    return profile!;
  });

export const logoutCustomer = createServerFn({ method: "POST" }).handler(async () => {
  await clearCustomerSession();
  return { ok: true };
});

export const getCurrentCustomer = createServerFn({ method: "GET" }).handler(async () => {
  const user = await getCustomerAuthUser();
  if (!user) return null;
  return getCustomerProfile(user.customerId);
});

export const saveCustomerAccount = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      name: z.string().min(2).max(120),
      phone: z.string().min(7).max(32),
      email: z.string().email().max(160).optional().or(z.literal("")),
      preferredLocationId: z.number().int().positive().nullable().optional(),
      addressDetail: z.string().max(200).optional().or(z.literal("")),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireCustomerAuth();
    const profile = await updateCustomerProfile(user.customerId, {
      name: data.name,
      phone: data.phone,
      email: data.email?.trim() || null,
      preferredLocationId: data.preferredLocationId ?? null,
      addressDetail: data.addressDetail?.trim() || null,
    });
    await createCustomerSession({
      customerId: profile.id,
      name: profile.name,
      phone: profile.phone,
      email: profile.email,
    });
    return profile;
  });

export const changeCustomerAccountPassword = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      currentPassword: z.string().min(1).max(100).optional().or(z.literal("")),
      newPassword: z.string().min(8).max(100),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireCustomerAuth();
    const profile = await getCustomerProfile(user.customerId);
    if (!profile) throw new Error("Account not found.");
    if (!profile.hasPassword) {
      return setCustomerPasswordIfMissing(user.customerId, data.newPassword);
    }
    if (!data.currentPassword?.trim()) {
      throw new Error("Current password is required.");
    }
    return changeCustomerPassword(user.customerId, data.currentPassword, data.newPassword);
  });

export const requestCustomerPasswordReset = createServerFn({ method: "POST" })
  .inputValidator(z.object({ identifier: z.string().min(3).max(160) }))
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("pwd-reset-customer");
    const key = data.identifier.trim().toLowerCase();
    assertRateLimit(`pwd-reset-customer:${ip}`, 10, 60 * 60_000);
    assertRateLimit(`pwd-reset-customer:${key}`, 5, 60 * 60_000);
    const { requestPasswordReset } = await import("../services/password-reset.server");
    return requestPasswordReset("customer", data.identifier);
  });

export const confirmCustomerPasswordReset = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      token: z.string().min(32).max(200),
      newPassword: z.string().min(8).max(100),
    }),
  )
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("pwd-reset-confirm");
    assertRateLimit(`pwd-reset-confirm:${ip}`, 20, 60 * 60_000);
    const { resetPasswordWithToken } = await import("../services/password-reset.server");
    return resetPasswordWithToken({
      audience: "customer",
      token: data.token,
      newPassword: data.newPassword,
    });
  });

export const startGoogleLogin = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      origin: z.string().url().max(300),
      returnTo: z.string().max(200).optional(),
    }),
  )
  .handler(async ({ data }) => {
    return buildGoogleAuthUrl(data.origin, data.returnTo || "/account");
  });

export const finishGoogleLogin = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      code: z.string().min(1).max(2000),
      state: z.string().min(1).max(500),
      origin: z.string().url().max(300),
    }),
  )
  .handler(async ({ data }) => {
    const { user, returnTo } = await completeGoogleOAuth(data);
    await createCustomerSession(user);
    return { returnTo, profile: await getCustomerProfile(user.customerId) };
  });

export const startFacebookLogin = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      origin: z.string().url().max(300),
      returnTo: z.string().max(200).optional(),
    }),
  )
  .handler(async ({ data }) => {
    return buildFacebookAuthUrl(data.origin, data.returnTo || "/account");
  });

export const finishFacebookLogin = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      code: z.string().min(1).max(2000),
      state: z.string().min(1).max(500),
      origin: z.string().url().max(300),
    }),
  )
  .handler(async ({ data }) => {
    const { user, returnTo } = await completeFacebookOAuth(data);
    await createCustomerSession(user);
    return { returnTo, profile: await getCustomerProfile(user.customerId) };
  });

export const startInstagramLogin = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      origin: z.string().url().max(300),
      returnTo: z.string().max(200).optional(),
    }),
  )
  .handler(async ({ data }) => {
    return buildInstagramAuthUrl(data.origin, data.returnTo || "/account");
  });

export const finishInstagramLogin = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      code: z.string().min(1).max(2000),
      state: z.string().min(1).max(500),
      origin: z.string().url().max(300),
    }),
  )
  .handler(async ({ data }) => {
    const { user, returnTo } = await completeInstagramOAuth(data);
    await createCustomerSession(user);
    return { returnTo, profile: await getCustomerProfile(user.customerId) };
  });

// ——— Settings ———

export const saveSettings = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      currencyCode: z.string().min(1).max(8).optional(),
      currencySymbol: z.string().min(1).max(12).optional(),
      currencyDecimals: z.number().int().min(0).max(4).optional(),
      timezone: z.string().min(1).max(64).optional(),
      orderCutoffTime: z
        .string()
        .regex(/^\d{1,2}:\d{2}$/, "Use HH:mm (24-hour) for cut-off time.")
        .optional(),
      acceptingOrders: z.boolean().optional(),
      merchantCode: z.string().max(200).optional(),
      kitchenPhone: z.string().max(40).optional(),
      whatsappPhone: z.string().max(40).optional(),
      siteName: z.string().max(120).optional(),
      codMaxQuantity: z.number().int().min(1).max(20).optional(),
      requireCallForCodNew: z.boolean().optional(),
      notifyWhatsappEnabled: z.boolean().optional(),
      notifyEmailEnabled: z.boolean().optional(),
      notifyOnNewOrder: z.boolean().optional(),
      notifyCustomerWhatsapp: z.boolean().optional(),
      notifyTeamWhatsapp: z.boolean().optional(),
      notifyTeamEmail: z.boolean().optional(),
      whatsappMode: z.enum(["webhook", "log_only"]).optional(),
      whatsappWebhookUrl: z.string().max(500).optional(),
      whatsappApiToken: z.string().max(500).optional(),
      emailMode: z.enum(["webhook", "sender", "log_only"]).optional(),
      emailWebhookUrl: z.string().max(500).optional(),
      senderApiToken: z.string().max(4096).optional(),
      notifyTeamTelegram: z.boolean().optional(),
      telegramBotToken: z.string().max(200).optional(),
      telegramChatId: z.string().max(64).optional(),
      emailFrom: z.string().max(200).optional(),
      teamNotifyEmail: z.string().max(200).optional(),
      teamNotifyWhatsapp: z.string().max(40).optional(),
      whatsappTemplateCustomer: z.string().max(2000).optional(),
      whatsappTemplateTeam: z.string().max(2000).optional(),
      emailTemplateSubject: z.string().max(255).optional(),
      emailTemplateBody: z.string().max(4000).optional(),
      onlinePaymentProvider: z.enum(["none", "flutterwave", "pesapal"]).optional(),
      flutterwaveEnabled: z.boolean().optional(),
      flutterwavePublicKey: z.string().max(200).optional(),
      flutterwaveSecretKey: z.string().max(200).optional(),
      pesapalEnabled: z.boolean().optional(),
      pesapalConsumerKey: z.string().max(200).optional(),
      pesapalConsumerSecret: z.string().max(200).optional(),
      pesapalEnvironment: z.enum(["sandbox", "live"]).optional(),
      googleAuthEnabled: z.boolean().optional(),
      googleClientId: z.string().max(200).optional(),
      googleClientSecret: z.string().max(200).optional(),
      facebookAuthEnabled: z.boolean().optional(),
      instagramAuthEnabled: z.boolean().optional(),
      facebookAppId: z.string().max(200).optional(),
      facebookAppSecret: z.string().max(200).optional(),
      googleMapsBrowserKey: z.string().max(200).optional(),
      instagramUrl: z.string().max(300).optional(),
      faviconUrl: z.string().max(500).optional(),
      displayFont: z.string().min(1).max(64).optional(),
      bodyFont: z.string().min(1).max(64).optional(),
      storefrontLayout: z.enum(["orbit", "ledger", "stage"]).optional(),
      themeBackground: z.string().max(16).optional(),
      themeForeground: z.string().max(16).optional(),
      themePrimary: z.string().max(16).optional(),
      themeSurface: z.string().max(16).optional(),
      themeAccent: z.string().max(16).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireAuth();
    const notifyKeys = [
      "notifyWhatsappEnabled",
      "notifyEmailEnabled",
      "notifyOnNewOrder",
      "notifyCustomerWhatsapp",
      "notifyTeamWhatsapp",
      "notifyTeamEmail",
      "whatsappMode",
      "whatsappWebhookUrl",
      "whatsappApiToken",
      "emailMode",
      "emailWebhookUrl",
      "senderApiToken",
      "notifyTeamTelegram",
      "telegramBotToken",
      "telegramChatId",
      "emailFrom",
      "teamNotifyEmail",
      "teamNotifyWhatsapp",
      "whatsappTemplateCustomer",
      "whatsappTemplateTeam",
      "emailTemplateSubject",
      "emailTemplateBody",
    ] as const;
    const flwKeys = [
      "onlinePaymentProvider",
      "flutterwaveEnabled",
      "flutterwavePublicKey",
      "flutterwaveSecretKey",
      "pesapalEnabled",
      "pesapalConsumerKey",
      "pesapalConsumerSecret",
      "pesapalEnvironment",
    ] as const;
    const socialKeys = [
      "googleAuthEnabled",
      "googleClientId",
      "googleClientSecret",
      "facebookAuthEnabled",
      "instagramAuthEnabled",
      "facebookAppId",
      "facebookAppSecret",
      "googleMapsBrowserKey",
    ] as const;
    const themeKeys = [
      "storefrontLayout",
      "themeBackground",
      "themeForeground",
      "themePrimary",
      "themeSurface",
      "themeAccent",
      "displayFont",
      "bodyFont",
      "faviconUrl",
    ] as const;
    const touchesNotify = notifyKeys.some((k) => data[k] !== undefined);
    const touchesFlw = flwKeys.some((k) => data[k] !== undefined);
    const touchesSocial = socialKeys.some((k) => data[k] !== undefined);
    const touchesTheme = themeKeys.some((k) => data[k] !== undefined);
    if (touchesNotify || touchesFlw || touchesSocial || touchesTheme) {
      if (user.role !== "admin") {
        throw new Error(
          "Only admins can configure payment, social sign-in, theme, and notification automation.",
        );
      }
    } else if (user.role !== "admin" && user.role !== "manager") {
      throw new Error("Manager or admin access required.");
    }
    return toAdminSettings(await updateAppSettings(data));
  });

export const fetchNotifications = createServerFn({ method: "GET" }).handler(async () => {
  await requireManagerOrAdmin();
  return listNotifications(80);
});

export const testNotification = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      channel: z.enum(["whatsapp", "email", "telegram"]),
      recipient: z.string().max(200),
    }),
  )
  .handler(async ({ data }) => {
    await requireAdmin();
    return sendTestNotification(data.channel, data.recipient);
  });

// ——— Meals / promos / analytics (admin desk) ———

export const fetchAdminMeals = createServerFn({ method: "GET" }).handler(async () => {
  await requireManagerOrAdmin();
  return listAllMeals();
});

export const saveMeal = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number().int().positive().optional(),
      slug: z.string().min(1).max(64),
      serviceDate: z.string().min(8),
      title: z.string().min(2).max(28),
      shortDescription: z.string().max(500),
      longDescription: z.string().min(2),
      price: z.number().positive(),
      imageUrl: z.string().max(500),
      ingredients: z.array(z.string()),
      allergens: z.array(z.string()),
      isPopular: z.boolean().optional(),
      available: z.boolean().optional(),
      maxPlates: z.number().int().min(0).max(100000).nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    await requireManagerOrAdmin();
    return upsertMeal(data);
  });

export const deleteMeal = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    await requireManagerOrAdmin();
    return softDeleteMeal(data.id);
  });

export const uploadMealImage = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      dataUrl: z.string().min(32).max(6_000_000),
    }),
  )
  .handler(async ({ data }) => {
    await requireManagerOrAdmin();
    const imageUrl = await saveMealImageFromDataUrl(data.dataUrl);
    return { imageUrl };
  });

export const uploadFavicon = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      dataUrl: z.string().min(32).max(6_000_000),
    }),
  )
  .handler(async ({ data }) => {
    await requireManagerOrAdmin();
    const faviconUrl = await saveFaviconFromDataUrl(data.dataUrl);
    await updateAppSettings({ faviconUrl });
    return { faviconUrl };
  });

export const fetchPromos = createServerFn({ method: "GET" }).handler(async () => {
  await requireManagerOrAdmin();
  return listPromotions();
});

export const addPromo = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      code: z.string().min(2).max(40),
      discountType: z.enum(["percent", "flat"]),
      discountValue: z.number().positive(),
      maxUses: z.number().int().positive().nullable().optional(),
      expiresAt: z.string().nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    await requireManagerOrAdmin();
    return createPromotion(data);
  });

export const togglePromo = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().positive(), active: z.boolean() }))
  .handler(async ({ data }) => {
    await requireManagerOrAdmin();
    await setPromotionActive(data.id, data.active);
    return { ok: true };
  });

export const fetchFeedbackList = createServerFn({ method: "GET" }).handler(async () => {
  await requireManagerOrAdmin();
  return listFeedback();
});

export const fetchAnalytics = createServerFn({ method: "GET" }).handler(async () => {
  await requireManagerOrAdmin();
  return getAnalytics();
});

// ——— Staff accounts ———

export const fetchStaff = createServerFn({ method: "GET" }).handler(async () => {
  await requireManagerOrAdmin();
  return listStaff();
});

export const addStaff = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      name: z.string().min(2).max(120),
      email: z.string().email(),
      password: z.string().min(8).max(100),
      role: z.enum(["admin", "manager", "staff", "kitchen", "rider"]).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireManagerOrAdmin();
    if (data.role === "admin" && user.role !== "admin") {
      throw new Error("Only admins can create admin accounts.");
    }
    if (data.role === "manager" && user.role !== "admin") {
      throw new Error("Only admins can create manager accounts.");
    }
    return createStaffMember(data);
  });

export const setStaffStatus = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().positive(), active: z.boolean() }))
  .handler(async ({ data }) => {
    const user = await requireManagerOrAdmin();
    return setStaffActive(data.id, data.active, { role: user.role, userId: user.userId });
  });

export const resetStaffPassword = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number().int().positive(),
      newPassword: z.string().min(8).max(100),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireManagerOrAdmin();
    return adminResetPassword(data.id, data.newPassword, {
      role: user.role,
      userId: user.userId,
    });
  });

// ——— Customers ———

export const fetchCustomers = createServerFn({ method: "GET" })
  .inputValidator(
    z
      .object({
        type: z.enum(["all", "first_time", "repeat"]).optional(),
        q: z.string().max(80).optional(),
      })
      .optional(),
  )
  .handler(async ({ data }) => {
    await requireStaffOrAdmin();
    return listCustomers({ type: data?.type ?? "all", q: data?.q });
  });

export const fetchCustomerDetail = createServerFn({ method: "GET" })
  .inputValidator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    await requireStaffOrAdmin();
    const detail = await getCustomerDetail(data.id);
    if (!detail) throw new Error("Customer not found.");
    return detail;
  });

export const saveCustomer = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number().int().positive(),
      name: z.string().max(120).nullable().optional(),
      email: z.string().email().nullable().optional().or(z.literal("")),
      notes: z.string().max(2000).nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    await requireStaffOrAdmin();
    return updateCustomer({
      id: data.id,
      name: data.name,
      email: data.email === "" ? null : data.email,
      notes: data.notes,
    });
  });

export const setCustomerLocks = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number().int().positive(),
      forcePrepaid: z.boolean().optional(),
      blocked: z.boolean().optional(),
      blockedReason: z.string().max(255).nullable().optional(),
    }),
  )
  .handler(async ({ data }) => {
    await requireManagerOrAdmin();
    return setCustomerRestrictions(data);
  });

// ——— Orders ———

export const fetchOrders = createServerFn({ method: "GET" })
  .inputValidator(
    z
      .object({
        status: z
          .enum([
            "all",
            "live",
            "attention",
            "pool",
            "mine",
            "pending",
            "confirmed",
            "out_for_delivery",
            "delivered",
            "cancelled",
          ])
          .optional(),
        q: z.string().max(120).optional(),
        payment: z.enum(["all", "cod", "momo", "card"]).optional(),
        serviceDate: z.string().max(32).optional(),
        page: z.number().int().positive().optional(),
        pageSize: z.number().int().positive().max(100).optional(),
      })
      .optional(),
  )
  .handler(async ({ data }) => {
    const user = await requireStaffOrAdmin();
    await ensureDeliveryColumns();
    return listDeliveryOrders({
      status: data?.status ?? "all",
      q: data?.q,
      payment: data?.payment ?? "all",
      serviceDate: data?.serviceDate,
      page: data?.page ?? 1,
      pageSize: data?.pageSize ?? 25,
      viewerStaffId: user.userId,
    });
  });

export const fetchOrderNotes = createServerFn({ method: "GET" })
  .inputValidator(z.object({ orderId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    await requireStaffOrAdmin();
    return listOrderStaffNotes(data.orderId);
  });

export const addOrderNote = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      orderId: z.number().int().positive(),
      body: z.string().min(2).max(4000),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireStaffOrAdmin();
    return addOrderStaffNote({
      orderId: data.orderId,
      staffId: user.userId,
      staffName: user.name,
      body: data.body,
    });
  });

export const claimOrder = createServerFn({ method: "POST" })
  .inputValidator(z.object({ orderId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const user = await requireStaffOrAdmin();
    const force = user.role === "admin" || user.role === "manager";
    return claimOrderForStaff({
      orderId: data.orderId,
      staffId: user.userId,
      staffName: user.name,
      force,
    });
  });

export const releaseOrder = createServerFn({ method: "POST" })
  .inputValidator(z.object({ orderId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const user = await requireStaffOrAdmin();
    const force = user.role === "admin" || user.role === "manager";
    return releaseOrderClaim({
      orderId: data.orderId,
      staffId: user.userId,
      staffName: user.name,
      force,
    });
  });

export const setOrderStatus = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number().int().positive(),
      status: z.enum(["pending", "confirmed", "out_for_delivery", "delivered", "cancelled"]),
      overrideCallRequirement: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireStaffOrAdmin();
    const isManager = user.role === "admin" || user.role === "manager";
    const allowOverride = !!data.overrideCallRequirement && isManager;
    return updateOrderStatus(data.id, data.status, {
      allowCallOverride: allowOverride,
      isManager,
    });
  });

// ——— Delivery / riders ———

export const fetchRiders = createServerFn({ method: "GET" }).handler(async () => {
  await requireStaffOrAdmin();
  return listRiders();
});

export const assignOrderRider = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      orderId: z.number().int().positive(),
      riderId: z.number().int().positive(),
    }),
  )
  .handler(async ({ data }) => {
    await requireStaffOrAdmin();
    return assignRiderToOrder(data.orderId, data.riderId);
  });

export const handoffOrderToRider = createServerFn({ method: "POST" })
  .inputValidator(z.object({ orderId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const user = await requireStaffOrAdmin();
    return markOrderPickedUp(data.orderId, { staffId: user.userId });
  });

export const fetchRiderBoard = createServerFn({ method: "GET" })
  .inputValidator(
    z
      .object({
        recentPage: z.number().int().positive().optional(),
        recentPageSize: z.number().int().positive().max(50).optional(),
        q: z.string().max(120).optional(),
      })
      .optional(),
  )
  .handler(async ({ data }) => {
    const user = await requireRider();
    return listRiderBoard(user.userId, {
      recentPage: data?.recentPage,
      recentPageSize: data?.recentPageSize,
      q: data?.q,
    });
  });

export const riderTakeOrder = createServerFn({ method: "POST" })
  .inputValidator(z.object({ orderId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const user = await requireRider();
    return riderAcceptOrder(data.orderId, user.userId);
  });

export const riderPickupOrder = createServerFn({ method: "POST" })
  .inputValidator(z.object({ orderId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const user = await requireRider();
    return markOrderPickedUp(data.orderId, { riderId: user.userId });
  });

export const riderPingLocation = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      orderId: z.number().int().positive(),
      lat: z.number().min(-90).max(90),
      lng: z.number().min(-180).max(180),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireRider();
    return updateRiderLocation(data.orderId, user.userId, data.lat, data.lng);
  });

export const riderDeliverOrder = createServerFn({ method: "POST" })
  .inputValidator(z.object({ orderId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const user = await requireRider();
    return riderMarkDelivered(data.orderId, user.userId);
  });

export const fetchMyOrders = createServerFn({ method: "GET" }).handler(async () => {
  const user = await requireCustomerAuth();
  return listCustomerOrders(user.customerId);
});

export const fetchMyOrderTracking = createServerFn({ method: "GET" })
  .inputValidator(z.object({ orderNo: z.string().min(3).max(40) }))
  .handler(async ({ data }) => {
    const user = await requireCustomerAuth();
    const order = await getCustomerOrderTracking(user.customerId, data.orderNo);
    return { order, tracking: toTrackingPayload(order) };
  });

export const confirmOrderCall = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      orderId: z.number().int().positive(),
      notes: z.string().min(3).max(2000),
      outcome: z.enum(["reached", "no_answer", "confirmed", "issue"]).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireStaffOrAdmin();
    return logOrderCall({
      orderId: data.orderId,
      staffId: user.userId,
      staffName: user.name,
      notes: data.notes,
      outcome: data.outcome,
    });
  });

export const fetchCatering = createServerFn({ method: "GET" })
  .inputValidator(
    z
      .object({
        status: z
          .enum([
            "all",
            "open",
            "reminders",
            "new",
            "contacted",
            "quoted",
            "won",
            "lost",
            "closed",
          ])
          .optional(),
        q: z.string().max(120).optional(),
        page: z.number().int().positive().optional(),
        pageSize: z.number().int().positive().max(100).optional(),
      })
      .optional(),
  )
  .handler(async ({ data }) => {
    await requireStaffOrAdmin();
    return listCateringEnquiries({
      status: data?.status ?? "all",
      q: data?.q,
      page: data?.page ?? 1,
      pageSize: data?.pageSize ?? 25,
    });
  });

export const setCateringStatus = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number().int().positive(),
      status: z.enum(["new", "contacted", "quoted", "won", "lost", "closed"]),
    }),
  )
  .handler(async ({ data }) => {
    await requireStaffOrAdmin();
    return updateCateringStatus(data.id, data.status);
  });

export const updateCatering = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number().int().positive(),
      status: z.enum(["new", "contacted", "quoted", "won", "lost", "closed"]).optional(),
      staffNotes: z.string().max(4000).nullable().optional(),
      eventLocation: z.string().max(255).nullable().optional(),
      reminderAt: z.string().max(32).nullable().optional(),
      markContacted: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    await requireStaffOrAdmin();
    return updateCateringEnquiry(data);
  });

export const confirmOrderPayment = createServerFn({ method: "POST" })
  .inputValidator(z.object({ orderId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    const user = await requireManagerOrAdmin();
    return markOrderPaymentReceived({ orderId: data.orderId, staffId: user.userId });
  });

export const confirmFlutterwavePayment = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      transactionId: z.string().min(1).max(64),
      txRef: z.string().max(64).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("flw-confirm");
    assertRateLimit(`flw-confirm:${ip}`, 40, 15 * 60_000);
    assertRateLimit(`flw-confirm:${data.transactionId}`, 20, 15 * 60_000);
    return confirmFlutterwaveCheckout(data);
  });

export const confirmPesapalPayment = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      orderTrackingId: z.string().min(1).max(80),
      merchantReference: z.string().max(64).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("pesapal-confirm");
    assertRateLimit(`pesapal-confirm:${ip}`, 40, 15 * 60_000);
    assertRateLimit(`pesapal-confirm:${data.orderTrackingId}`, 20, 15 * 60_000);
    return confirmPesapalCheckout(data);
  });

export const fetchLocations = createServerFn({ method: "GET" })
  .inputValidator(
    z
      .object({
        activeOnly: z.boolean().optional(),
      })
      .optional(),
  )
  .handler(async ({ data }) => listDeliveryLocations({ activeOnly: data?.activeOnly }));

export const saveLocation = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number().int().positive().optional(),
      name: z.string().min(2).max(120),
      active: z.boolean().optional(),
      sortOrder: z.number().int().optional(),
      deliveryFee: z.number().min(0).optional(),
    }),
  )
  .handler(async ({ data }) => {
    await requireManagerOrAdmin();
    if (data.id) {
      return updateDeliveryLocation({
        id: data.id,
        name: data.name,
        active: data.active,
        sortOrder: data.sortOrder,
        deliveryFee: data.deliveryFee,
      });
    }
    return createDeliveryLocation(data.name, data.deliveryFee ?? 0);
  });

export const removeLocation = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    await requireManagerOrAdmin();
    return deleteDeliveryLocation(data.id);
  });
