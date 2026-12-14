import type { RowDataPacket } from "mysql2";
import { execute, queryRows } from "../db.server";
import { assertSafeWebhookUrl } from "../security.server";
import {
  formatMoney,
  type AppSettings,
  type NotificationRecord,
  type NotifyStatus,
  type OrderStatus,
} from "../types";
import { ensureFeatureSchema } from "./feature-schema.server";
import { getAppSettings } from "./settings.server";

/** Lazy import avoids a module cycle (tracking → delivery → notifications). */
async function trackingUrl(orderNo: string, opts?: { rate?: boolean }) {
  try {
    const { orderTrackingUrl } = await import("./tracking.server");
    return orderTrackingUrl(orderNo, opts);
  } catch (err) {
    console.error("[notifications] could not build tracking link", err);
    return "";
  }
}

/** Telegram Bot API — free, instant kitchen alerts with sound on phones/desktops. */
async function deliverTelegram(settings: AppSettings, text: string): Promise<DeliverResult> {
  const token = settings.telegramBotToken.trim();
  const chatId = settings.telegramChatId.trim();
  if (!token || !chatId) {
    return { status: "skipped", error: "Telegram bot token or chat id not set." };
  }
  try {
    const res = await fetch(`https://api.telegram.org/bot${encodeURIComponent(token)}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text: text.slice(0, 4000), disable_web_page_preview: true }),
      redirect: "error",
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { description?: string } | null;
      return { status: "failed", error: data?.description || `Telegram HTTP ${res.status}` };
    }
    return { status: "sent", error: null };
  } catch (e) {
    return { status: "failed", error: e instanceof Error ? e.message : "Telegram send failed" };
  }
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "received",
  confirmed: "confirmed",
  out_for_delivery: "out for delivery",
  delivered: "delivered",
  cancelled: "cancelled",
};

type NotifRow = RowDataPacket & {
  id: number;
  channel: "whatsapp" | "email";
  recipient: string;
  subject: string | null;
  body: string;
  related_order_no: string | null;
  status: NotifyStatus;
  error_message: string | null;
  created_at: string;
  sent_at: string | null;
};

type DeliverResult = { status: NotifyStatus; error: string | null };

function mapNotif(r: NotifRow): NotificationRecord {
  return {
    id: r.id,
    channel: r.channel,
    recipient: r.recipient,
    subject: r.subject,
    body: r.body,
    relatedOrderNo: r.related_order_no,
    status: r.status,
    errorMessage: r.error_message,
    createdAt: r.created_at,
    sentAt: r.sent_at,
  };
}

function renderTemplate(template: string, vars: Record<string, string>) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? "");
}

function normalizeBearerToken(raw: string) {
  const token = raw.trim().replace(/^Bearer\s+/i, "").trim();
  // Strip accidental wrapping quotes from copy/paste
  return token.replace(/^["']|["']$/g, "").trim();
}

function parseSenderError(status: number, data: unknown): string {
  if (!data || typeof data !== "object") return `Sender.net HTTP ${status}`;
  const obj = data as Record<string, unknown>;
  if (typeof obj.message === "string" && obj.message.trim()) return obj.message.trim();
  if (typeof obj.error === "string" && obj.error.trim()) return obj.error.trim();
  if (obj.errors && typeof obj.errors === "object") {
    const parts: string[] = [];
    for (const [key, val] of Object.entries(obj.errors as Record<string, unknown>)) {
      if (Array.isArray(val)) parts.push(`${key}: ${val.map(String).join(", ")}`);
      else if (val != null) parts.push(`${key}: ${String(val)}`);
    }
    if (parts.length) return parts.join("; ");
  }
  return `Sender.net HTTP ${status}`;
}

async function deliverWhatsappTransport(
  settings: AppSettings,
  recipient: string,
  body: string,
): Promise<DeliverResult> {
  if (settings.whatsappMode === "log_only") {
    console.info("[whatsapp:log_only]", { to: recipient, body });
    return { status: "skipped", error: "log_only mode" };
  }
  if (!settings.whatsappWebhookUrl) {
    return {
      status: "skipped",
      error: "WhatsApp webhook URL not configured.",
    };
  }
  try {
    const webhookUrl = assertSafeWebhookUrl(settings.whatsappWebhookUrl, "WhatsApp webhook");
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(settings.whatsappApiToken
          ? { Authorization: `Bearer ${normalizeBearerToken(settings.whatsappApiToken)}` }
          : {}),
      },
      body: JSON.stringify({ to: recipient, message: body, channel: "whatsapp" }),
      redirect: "error",
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      return { status: "failed", error: `Webhook HTTP ${res.status}` };
    }
    return { status: "sent", error: null };
  } catch (e) {
    return {
      status: "failed",
      error: e instanceof Error ? e.message : "WhatsApp send failed",
    };
  }
}

async function deliverWhatsapp(settings: AppSettings, recipient: string, body: string) {
  if (!settings.notifyWhatsappEnabled) {
    return { status: "skipped" as const, error: "WhatsApp notifications disabled." };
  }
  return deliverWhatsappTransport(settings, recipient, body);
}

/** System WhatsApp (password reset, etc.) — needs webhook configured; ignores order-alert toggle. */
export async function sendSystemWhatsapp(input: { recipient: string; body: string }) {
  const settings = await getAppSettings();
  return deliverWhatsappTransport(settings, input.recipient, input.body);
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Sender.net transactional API:
 * POST https://api.sender.net/v2/message/send
 * Auth: Authorization: Bearer <API access token>
 * Required: from.{email,name}, to.email, subject (+ html and/or text)
 * From address must be on a domain verified in the Sender.net account.
 */
async function deliverViaSender(
  settings: AppSettings,
  recipient: string,
  subject: string,
  body: string,
): Promise<DeliverResult> {
  const token = normalizeBearerToken(settings.senderApiToken || "");
  if (!token) {
    return { status: "failed", error: "Sender.net API token not configured." };
  }
  if (token.length < 20) {
    return {
      status: "failed",
      error:
        "Sender.net API token looks too short. Paste the full token from Account → API access tokens.",
    };
  }

  const fromEmail = (settings.emailFrom || "").trim();
  if (!fromEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail)) {
    return {
      status: "failed",
      error: "Set a valid From email on a domain verified in Sender.net.",
    };
  }

  const toEmail = recipient.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail)) {
    return { status: "failed", error: "Recipient must be a valid email address." };
  }

  const fromName = (settings.siteName || "Table Theory").trim().slice(0, 120) || "Table Theory";
  const safeSubject = subject.trim().slice(0, 200) || "Table Theory";
  const textBody = body.trim() || " ";
  const htmlBody = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.55;color:#111">
${escapeHtml(textBody).replace(/\n/g, "<br/>")}
</div>`;

  const payload = {
    from: { email: fromEmail, name: fromName },
    to: { email: toEmail },
    subject: safeSubject,
    text: textBody,
    html: htmlBody,
  };

  try {
    const res = await fetch("https://api.sender.net/v2/message/send", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
    });

    let data: unknown = null;
    const raw = await res.text();
    if (raw) {
      try {
        data = JSON.parse(raw);
      } catch {
        data = { message: raw.slice(0, 300) };
      }
    }

    if (!res.ok) {
      const detail = parseSenderError(res.status, data);
      console.error("[sender.net] send failed", res.status, detail, data);
      return { status: "failed", error: detail };
    }

    const okObj = data as { success?: boolean; message?: string; emailId?: string } | null;
    if (okObj && okObj.success === false) {
      return {
        status: "failed",
        error: okObj.message || "Sender.net rejected the message.",
      };
    }

    console.info("[sender.net] sent", {
      to: toEmail,
      emailId: okObj?.emailId ?? null,
    });
    return { status: "sent", error: null };
  } catch (e) {
    console.error("[sender.net] request error", e);
    return {
      status: "failed",
      error: e instanceof Error ? e.message : "Sender.net send failed",
    };
  }
}

async function deliverEmailTransport(
  settings: AppSettings,
  recipient: string,
  subject: string,
  body: string,
): Promise<DeliverResult> {
  if (settings.emailMode === "log_only") {
    console.info("[email:log_only]", { to: recipient, subject, body });
    return { status: "skipped", error: "Email mode is log_only (dry run)." };
  }

  const hasSenderToken = Boolean(normalizeBearerToken(settings.senderApiToken || ""));
  // Always use Sender.net when mode is sender, or when a token is saved
  if (settings.emailMode === "sender" || hasSenderToken) {
    return deliverViaSender(settings, recipient, subject, body);
  }

  if (!settings.emailWebhookUrl?.trim()) {
    return {
      status: "failed",
      error:
        "No email transport ready. Set Email mode to Sender.net (API) and paste your API token, then Save.",
    };
  }
  try {
    const webhookUrl = assertSafeWebhookUrl(settings.emailWebhookUrl, "Email webhook");
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from: settings.emailFrom,
        to: recipient,
        subject,
        text: body,
        channel: "email",
      }),
      redirect: "error",
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      return { status: "failed", error: `Webhook HTTP ${res.status}` };
    }
    return { status: "sent", error: null };
  } catch (e) {
    return {
      status: "failed",
      error: e instanceof Error ? e.message : "Email send failed",
    };
  }
}

async function deliverEmail(
  settings: AppSettings,
  recipient: string,
  subject: string,
  body: string,
): Promise<DeliverResult> {
  if (!settings.notifyEmailEnabled) {
    return { status: "skipped", error: "Email notifications disabled." };
  }
  return deliverEmailTransport(settings, recipient, subject, body);
}

/**
 * System / transactional mail (password reset, order confirmations, status updates).
 * Uses Sender.net / webhook transport and is logged in the notifications table.
 * Does not require the "Email channel" order-alert toggle.
 */
export async function sendSystemEmail(input: {
  recipient: string;
  subject: string;
  body: string;
  orderNo?: string | null;
}) {
  const settings = await getAppSettings();
  return queueAndSend({
    channel: "email",
    recipient: input.recipient,
    subject: input.subject,
    body: input.body,
    orderNo: input.orderNo ?? null,
    deliver: () =>
      deliverEmailTransport(settings, input.recipient, input.subject, input.body),
  });
}

async function queueAndSend(input: {
  channel: "whatsapp" | "email";
  recipient: string;
  subject?: string | null;
  body: string;
  orderNo?: string | null;
  deliver: () => Promise<DeliverResult>;
}): Promise<DeliverResult> {
  if (!input.recipient.trim()) {
    return { status: "failed", error: "Empty recipient." };
  }
  const insert = await execute(
    `INSERT INTO notifications (channel, recipient, subject, body, related_order_no, status)
     VALUES (:channel, :recipient, :subject, :body, :orderNo, 'queued')`,
    {
      channel: input.channel,
      recipient: input.recipient.trim(),
      subject: input.subject ?? null,
      body: input.body,
      orderNo: input.orderNo ?? null,
    },
  );
  const id = Number(insert.insertId);
  let result: DeliverResult;
  try {
    result = await input.deliver();
  } catch (e) {
    result = {
      status: "failed",
      error: e instanceof Error ? e.message : "Delivery threw an unexpected error.",
    };
  }
  // Avoid duplicate named placeholders (:status twice) — mysql2 execute() breaks on that.
  const sentAtSql = result.status === "sent" ? "NOW()" : "NULL";
  await execute(
    `UPDATE notifications
     SET status = :statusVal,
         error_message = :errorMessage,
         sent_at = ${sentAtSql}
     WHERE id = :id`,
    {
      id,
      statusVal: result.status,
      errorMessage: result.error,
    },
  );
  return result;
}

export async function notifyNewOrder(order: {
  orderNo: string;
  customerName: string;
  phone: string;
  email?: string | null;
  address: string;
  mealTitle: string;
  payment: string;
  total: number;
}) {
  const settings = await getAppSettings();
  if (!settings.notifyOnNewOrder) return;

  const vars = {
    name: order.customerName,
    orderNo: order.orderNo,
    phone: order.phone,
    address: order.address,
    meal: order.mealTitle,
    payment: order.payment.toUpperCase(),
    total: formatMoney(order.total, settings),
    trackUrl: await trackingUrl(order.orderNo),
  };

  const customerEmail = order.email?.trim() || "";

  // Customer confirmation (transactional — does not require team email settings)
  if (customerEmail.includes("@")) {
    const subject = `Order ${order.orderNo} received · ${settings.siteName || "Table Theory"}`;
    const body = [
      `Hi ${order.customerName || "there"},`,
      ``,
      `Thanks for ordering with ${settings.siteName || "Table Theory"}.`,
      ``,
      `Order: ${order.orderNo}`,
      `Meal: ${order.mealTitle}`,
      `Total: ${vars.total}`,
      `Payment: ${vars.payment}`,
      `Delivery: ${order.address}`,
      ``,
      `We'll confirm and update you as the kitchen prepares your plate.`,
      ...(vars.trackUrl ? [``, `Track your order: ${vars.trackUrl}`] : []),
      ``,
      `${settings.siteName || "Table Theory"}`,
    ].join("\n");
    await sendSystemEmail({
      recipient: customerEmail,
      subject,
      body,
      orderNo: order.orderNo,
    }).catch((err) => console.error("[notifyNewOrder] customer email failed", err));
  }

  if (settings.notifyCustomerWhatsapp) {
    const body = renderTemplate(settings.whatsappTemplateCustomer, vars);
    await queueAndSend({
      channel: "whatsapp",
      recipient: order.phone,
      body,
      orderNo: order.orderNo,
      deliver: () => deliverWhatsapp(settings, order.phone, body),
    });
  }

  if (settings.notifyTeamWhatsapp && settings.teamNotifyWhatsapp) {
    const body = renderTemplate(settings.whatsappTemplateTeam, vars);
    await queueAndSend({
      channel: "whatsapp",
      recipient: settings.teamNotifyWhatsapp,
      body,
      orderNo: order.orderNo,
      deliver: () => deliverWhatsapp(settings, settings.teamNotifyWhatsapp, body),
    });
  }

  if (settings.notifyTeamTelegram) {
    const text = [
      `🍽 New order ${order.orderNo}`,
      `${order.customerName} · ${order.phone}`,
      `${order.mealTitle}`,
      `${vars.payment} · ${vars.total}`,
      `📍 ${order.address}`,
    ].join("\n");
    const res = await deliverTelegram(settings, text);
    if (res.status !== "sent") console.warn("[notifyNewOrder] telegram", res.error);
  }

  if (settings.notifyTeamEmail) {
    const teamTo = settings.teamNotifyEmail?.trim();
    if (!teamTo) {
      console.warn(
        "[notifyNewOrder] Team email is enabled but Team email address is empty. Set it in Settings → Email & alerts.",
      );
    } else {
      const subject = renderTemplate(settings.emailTemplateSubject, vars);
      const body = renderTemplate(settings.emailTemplateBody, vars);
      await queueAndSend({
        channel: "email",
        recipient: teamTo,
        subject,
        body,
        orderNo: order.orderNo,
        // Team alerts respect the Email channel toggle
        deliver: () => deliverEmail(settings, teamTo, subject, body),
      });
    }
  }
}

let orderEmailColumnReady = false;

/** Orders keep the email typed at checkout (guest checkouts never update the customer record). */
export async function ensureOrderEmailColumn() {
  if (orderEmailColumnReady) return;
  await ensureFeatureSchema();
  orderEmailColumnReady = true;
}

/** Best email for an order: the one typed at checkout, else the customer account email. */
export async function lookupOrderEmail(orderNo: string): Promise<string | null> {
  await ensureOrderEmailColumn();
  const rows = await queryRows<RowDataPacket & { email: string | null }>(
    `SELECT COALESCE(NULLIF(TRIM(o.customer_email), ''), c.email) AS email
     FROM orders o LEFT JOIN customers c ON c.id = o.customer_id
     WHERE o.order_no = :orderNo LIMIT 1`,
    { orderNo },
  );
  const email = rows[0]?.email?.trim() || "";
  return email.includes("@") ? email : null;
}

/** Email the customer once an online / MoMo prepayment is recorded. */
export async function notifyPaymentReceived(order: {
  orderNo: string;
  customerName: string;
  total: number;
}) {
  const email = await lookupOrderEmail(order.orderNo);
  if (!email) return;
  const settings = await getAppSettings();
  const site = settings.siteName || "Table Theory";
  await sendSystemEmail({
    recipient: email,
    subject: `Payment received for order ${order.orderNo} · ${site}`,
    body: [
      `Hi ${order.customerName || "there"},`,
      ``,
      `We've received your payment of ${formatMoney(order.total, settings)} for order ${order.orderNo}.`,
      `The kitchen will confirm your order shortly.`,
      ``,
      site,
    ].join("\n"),
    orderNo: order.orderNo,
  }).catch((err) => console.error("[notifyPaymentReceived] failed", err));
}

/** Email the customer when kitchen / delivery status moves forward. */
export async function notifyOrderStatusChange(order: {
  orderNo: string;
  customerName: string;
  /** Omit to look up the checkout / account email automatically. */
  email?: string | null;
  mealTitle: string;
  status: OrderStatus;
  total?: number;
}) {
  const email =
    (order.email === undefined ? await lookupOrderEmail(order.orderNo) : order.email)?.trim() ||
    "";
  if (!email.includes("@")) return;
  // Skip noisy pending→pending; only meaningful transitions
  if (order.status === "pending") return;

  const settings = await getAppSettings();
  const label = STATUS_LABEL[order.status] || order.status.replace(/_/g, " ");
  const subject = `Order ${order.orderNo} is ${label} · ${settings.siteName || "Table Theory"}`;
  const lines = [
    `Hi ${order.customerName || "there"},`,
    ``,
    `An update on your ${settings.siteName || "Table Theory"} order ${order.orderNo}:`,
    ``,
    `Status: ${label}`,
    `Meal: ${order.mealTitle}`,
  ];
  if (typeof order.total === "number") {
    lines.push(`Total: ${formatMoney(order.total, settings)}`);
  }
  if (order.status === "out_for_delivery") {
    lines.push(``, `Your plate is on the way.`);
  } else if (order.status === "delivered") {
    lines.push(``, `Enjoy your meal. We'd love your feedback when you have a moment.`);
  } else if (order.status === "cancelled") {
    lines.push(``, `If this was unexpected, reply or call the kitchen.`);
  } else if (order.status === "confirmed") {
    lines.push(``, `The kitchen has confirmed your order and will start preparing it.`);
  }
  if (order.status === "delivered") {
    const rateUrl = await trackingUrl(order.orderNo, { rate: true });
    if (rateUrl) lines.push(``, `How was it? Rate your plate (takes 5 seconds): ${rateUrl}`);
  } else if (order.status !== "cancelled") {
    const trackUrl = await trackingUrl(order.orderNo);
    if (trackUrl) lines.push(``, `Track your order: ${trackUrl}`);
  }
  lines.push(``, `${settings.siteName || "Table Theory"}`);

  await sendSystemEmail({
    recipient: email,
    subject,
    body: lines.join("\n"),
    orderNo: order.orderNo,
  }).catch((err) => console.error("[notifyOrderStatusChange] failed", err));
}

export async function listNotifications(limit = 50): Promise<NotificationRecord[]> {
  const rows = await queryRows<NotifRow>(
    `SELECT * FROM notifications ORDER BY created_at DESC LIMIT :limit`,
    { limit },
  );
  return rows.map(mapNotif);
}

export async function sendTestNotification(
  channel: "whatsapp" | "email" | "telegram",
  recipient: string,
) {
  const settings = await getAppSettings();
  if (channel === "telegram") {
    const res = await deliverTelegram(settings, "Table Theory test alert. Kitchen alerts are working ✅");
    if (res.status !== "sent") throw new Error(res.error || "Telegram test failed.");
    return { ok: true as const, status: res.status };
  }
  const body =
    channel === "whatsapp"
      ? "Table Theory test WhatsApp notification."
      : "Table Theory test email notification. If you received this, Sender.net (or your email webhook) is working.";
  const subject = "Table Theory test";

  // Tests bypass the order-alert channel toggles so you can verify transport setup.
  const result = await queueAndSend({
    channel,
    recipient,
    subject,
    body,
    deliver: () =>
      channel === "whatsapp"
        ? deliverWhatsappTransport(settings, recipient, body)
        : deliverEmailTransport(settings, recipient, subject, body),
  });

  if (result.status !== "sent") {
    throw new Error(result.error || `Test ${channel} ${result.status}.`);
  }
  return { ok: true as const, status: result.status };
}
