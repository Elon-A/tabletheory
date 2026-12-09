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

async function deliverWhatsapp(settings: AppSettings, recipient: string, body: string) {
  if (!settings.notifyWhatsappEnabled) {
    return { status: "skipped" as const, error: "WhatsApp notifications disabled." };
  }
  if (settings.whatsappMode === "log_only" || !settings.whatsappWebhookUrl) {
    return {
      status: "skipped" as const,
      error: settings.whatsappWebhookUrl
        ? "log_only mode"
        : "WhatsApp webhook URL not configured.",
    };
  }
  try {
    const webhookUrl = assertSafeWebhookUrl(settings.whatsappWebhookUrl, "WhatsApp webhook");
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(settings.whatsappApiToken
          ? { Authorization: `Bearer ${settings.whatsappApiToken}` }
          : {}),
      },
      body: JSON.stringify({ to: recipient, message: body, channel: "whatsapp" }),
      redirect: "error",
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) {
      return { status: "failed" as const, error: `Webhook HTTP ${res.status}` };
    }
    return { status: "sent" as const, error: null };
  } catch (e) {
    return {
      status: "failed" as const,
      error: e instanceof Error ? e.message : "WhatsApp send failed",
    };
  }
}

async function deliverEmail(
  settings: AppSettings,
  recipient: string,
  subject: string,
  body: string,
) {
  if (!settings.notifyEmailEnabled) {
    return { status: "skipped" as const, error: "Email notifications disabled." };
  }
  if (settings.emailMode === "log_only" || !settings.emailWebhookUrl) {
    return {
      status: "skipped" as const,
      error: settings.emailWebhookUrl ? "log_only mode" : "Email webhook URL not configured.",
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
      return { status: "failed" as const, error: `Webhook HTTP ${res.status}` };
    }
    return { status: "sent" as const, error: null };
  } catch (e) {
    return {
      status: "failed" as const,
      error: e instanceof Error ? e.message : "Email send failed",
    };
  }
}

async function queueAndSend(input: {
  channel: "whatsapp" | "email";
  recipient: string;
  subject?: string | null;
  body: string;
  orderNo?: string | null;
  deliver: () => Promise<{ status: NotifyStatus; error: string | null }>;
}) {
  if (!input.recipient.trim()) return;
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
  const result = await input.deliver();
  await execute(
    `UPDATE notifications SET status = :status, error_message = :error,
      sent_at = CASE WHEN :status = 'sent' THEN NOW() ELSE NULL END
     WHERE id = :id`,
    {
      id: insert.insertId,
      status: result.status,
      error: result.error,
    },
  );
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
      : "Table Theory test email notification.";
  const subject = "Table Theory test";
  await queueAndSend({
    channel,
    recipient,
    subject,
    body,
    deliver: () =>
      channel === "whatsapp"
        ? deliverWhatsapp(settings, recipient, body)
        : deliverEmail(settings, recipient, subject, body),
  });
  return { ok: true };
}
