import type { RowDataPacket } from "mysql2";
import { execute, queryRows } from "../db.server";
import { assertSafeWebhookUrl } from "../security.server";
import { formatMoney, type AppSettings, type NotificationRecord, type NotifyStatus } from "../types";
import { getAppSettings } from "./settings.server";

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
 * System mail (password reset, etc.) — uses From = emailFrom and the configured
 * Sender.net / webhook transport. Does not require "Email channel" order alerts.
 */
export async function sendSystemEmail(input: {
  recipient: string;
  subject: string;
  body: string;
}) {
  const settings = await getAppSettings();
  return deliverEmailTransport(
    settings,
    input.recipient,
    input.subject,
    input.body,
  );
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
  };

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

  if (settings.notifyTeamEmail && settings.teamNotifyEmail) {
    const subject = renderTemplate(settings.emailTemplateSubject, vars);
    const body = renderTemplate(settings.emailTemplateBody, vars);
    await queueAndSend({
      channel: "email",
      recipient: settings.teamNotifyEmail,
      subject,
      body,
      orderNo: order.orderNo,
      deliver: () => deliverEmail(settings, settings.teamNotifyEmail, subject, body),
    });
  }
}

export async function listNotifications(limit = 50): Promise<NotificationRecord[]> {
  const rows = await queryRows<NotifRow>(
    `SELECT * FROM notifications ORDER BY created_at DESC LIMIT :limit`,
    { limit },
  );
  return rows.map(mapNotif);
}

export async function sendTestNotification(channel: "whatsapp" | "email", recipient: string) {
  const settings = await getAppSettings();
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
