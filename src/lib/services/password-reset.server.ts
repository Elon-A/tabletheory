import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import type { RowDataPacket } from "mysql2";
import { execute, queryRows } from "../db.server";
import { loadEnvFile } from "../env.server";
import { assertPasswordStrength } from "../security.server";
import { siteOrigin } from "../seo";
import { getAppSettings } from "./settings.server";
import { sendSystemEmail, sendSystemWhatsapp } from "./notifications.server";

export type ResetAudience = "customer" | "staff";
type ResetChannel = "email" | "whatsapp";

type TokenRow = RowDataPacket & {
  id: number;
  audience: ResetAudience;
  subject_id: number;
  contact: string;
  channel: ResetChannel;
  token_hash: string;
  expires_at: Date | string;
  used_at: Date | string | null;
};

function hashToken(raw: string) {
  return createHash("sha256").update(raw).digest("hex");
}

function normalizePhone(phone: string) {
  return phone.replace(/\s+/g, "").trim();
}

function looksLikeEmail(value: string) {
  return value.includes("@");
}

export async function ensurePasswordResetTable() {
  await execute(
    `CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      audience ENUM('customer','staff') NOT NULL,
      subject_id INT UNSIGNED NOT NULL,
      contact VARCHAR(160) NOT NULL,
      channel ENUM('email','whatsapp') NOT NULL DEFAULT 'email',
      token_hash CHAR(64) NOT NULL,
      expires_at DATETIME NOT NULL,
      used_at DATETIME NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_reset_token_hash (token_hash),
      KEY idx_reset_subject (audience, subject_id),
      KEY idx_reset_expires (expires_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  );

  // Upgrade older installs that only had `email`
  try {
    await execute(
      `ALTER TABLE password_reset_tokens
       ADD COLUMN channel ENUM('email','whatsapp') NOT NULL DEFAULT 'email'`,
    );
  } catch {
    /* exists */
  }
  try {
    await execute(
      `ALTER TABLE password_reset_tokens
       CHANGE COLUMN email contact VARCHAR(160) NOT NULL`,
    );
  } catch {
    /* already renamed or never had email */
  }
}

async function findCustomerByEmail(email: string) {
  const rows = await queryRows<
    RowDataPacket & { id: number; email: string | null; phone: string | null; name: string | null }
  >(
    `SELECT id, email, phone, name FROM customers
     WHERE email IS NOT NULL AND LOWER(email) = LOWER(:email) AND blocked = 0
     LIMIT 1`,
    { email: email.trim() },
  );
  return rows[0] ?? null;
}

async function findCustomerByPhone(phoneRaw: string) {
  const phone = normalizePhone(phoneRaw);
  if (phone.length < 7) return null;
  const rows = await queryRows<
    RowDataPacket & { id: number; email: string | null; phone: string | null; name: string | null }
  >(
    `SELECT id, email, phone, name FROM customers
     WHERE phone = :phone AND blocked = 0
     LIMIT 1`,
    { phone },
  );
  return rows[0] ?? null;
}

async function findStaffByEmail(email: string) {
  const rows = await queryRows<
    RowDataPacket & { id: number; email: string; name: string; active: number }
  >(
    `SELECT id, email, name, active FROM staff_users
     WHERE LOWER(email) = LOWER(:email) LIMIT 1`,
    { email: email.trim() },
  );
  const row = rows[0];
  if (!row || !row.active) return null;
  return row;
}

async function createAndStoreToken(input: {
  audience: ResetAudience;
  subjectId: number;
  contact: string;
  channel: ResetChannel;
}) {
  await execute(
    `UPDATE password_reset_tokens SET used_at = NOW()
     WHERE audience = :audience AND subject_id = :id AND used_at IS NULL`,
    { audience: input.audience, id: input.subjectId },
  );

  const raw = randomBytes(32).toString("hex");
  const tokenHash = hashToken(raw);
  const expires = new Date(Date.now() + 60 * 60_000);

  await execute(
    `INSERT INTO password_reset_tokens (audience, subject_id, contact, channel, token_hash, expires_at)
     VALUES (:audience, :subjectId, :contact, :channel, :tokenHash, :expiresAt)`,
    {
      audience: input.audience,
      subjectId: input.subjectId,
      contact: input.contact,
      channel: input.channel,
      tokenHash,
      expiresAt: expires.toISOString().slice(0, 19).replace("T", " "),
    },
  );

  return raw;
}

function resetLink(audience: ResetAudience, rawToken: string) {
  loadEnvFile();
  const origin = siteOrigin();
  const path =
    audience === "customer"
      ? `/account/reset-password?token=${rawToken}`
      : `/portal/reset-password?token=${rawToken}`;
  return `${origin}${path}`;
}

/**
 * Request a password reset.
 * - Staff: email only
 * - Customer: email → email link, or phone → WhatsApp link
 */
export async function requestPasswordReset(audience: ResetAudience, identifierRaw: string) {
  await ensurePasswordResetTable();
  const identifier = identifierRaw.trim();
  if (!identifier) {
    throw new Error(
      audience === "customer"
        ? "Enter the email or phone number on your account."
        : "Enter a valid email address.",
    );
  }

  if (audience === "staff") {
    if (!looksLikeEmail(identifier)) {
      throw new Error("Enter your work email address.");
    }
    const staff = await findStaffByEmail(identifier.toLowerCase());
    const generic =
      "If that email is on file, we’ve sent a reset link. Check your inbox (and spam).";
    if (!staff?.email) return { ok: true as const, message: generic };

    const raw = await createAndStoreToken({
      audience: "staff",
      subjectId: staff.id,
      contact: staff.email,
      channel: "email",
    });
    const link = resetLink("staff", raw);
    const settings = await getAppSettings();
    const result = await sendSystemEmail({
      recipient: staff.email,
      subject: `Reset your ${settings.siteName || "Table Theory"} password`,
      body: [
        `Hi ${staff.name || "there"},`,
        ``,
        `We received a request to reset your password.`,
        `Open this link within the next hour to choose a new one:`,
        ``,
        link,
        ``,
        `If you didn’t ask for this, you can ignore this email.`,
        ``,
        `${settings.siteName || "Table Theory"}`,
      ].join("\n"),
    });
    if (result.status !== "sent") {
      console.error("[password-reset] staff email not sent:", result.error);
      throw new Error(
        result.error?.includes("token") || result.error?.includes("From email")
          ? "Password reset email could not be sent. Ask an admin to configure email (Sender.net) in Settings → Email & alerts."
          : `Password reset email failed: ${result.error || "unknown error"}`,
      );
    }
    return { ok: true as const, message: generic };
  }

  // Customer: email or phone
  if (looksLikeEmail(identifier)) {
    const generic =
      "If that email is on file, we’ve sent a reset link. Check your inbox (and spam).";
    const customer = await findCustomerByEmail(identifier.toLowerCase());
    if (!customer?.email) return { ok: true as const, message: generic };

    const raw = await createAndStoreToken({
      audience: "customer",
      subjectId: customer.id,
      contact: customer.email,
      channel: "email",
    });
    const link = resetLink("customer", raw);
    const settings = await getAppSettings();
    const result = await sendSystemEmail({
      recipient: customer.email,
      subject: `Reset your ${settings.siteName || "Table Theory"} password`,
      body: [
        `Hi ${customer.name || "there"},`,
        ``,
        `We received a request to reset your password.`,
        `Open this link within the next hour to choose a new one:`,
        ``,
        link,
        ``,
        `If you didn’t ask for this, you can ignore this email.`,
        ``,
        `${settings.siteName || "Table Theory"}`,
      ].join("\n"),
    });
    if (result.status !== "sent") {
      console.error("[password-reset] customer email not sent:", result.error);
      throw new Error(
        result.error?.includes("token") || result.error?.includes("From email")
          ? "Password reset email could not be sent. Ask an admin to configure email (Sender.net) in Settings → Email & alerts."
          : `Password reset email failed: ${result.error || "unknown error"}`,
      );
    }
    return { ok: true as const, message: generic };
  }

  // Phone → WhatsApp
  const generic =
    "If that phone number is on file, we’ve sent a WhatsApp message with a reset link.";
  const customer = await findCustomerByPhone(identifier);
  if (!customer?.phone) return { ok: true as const, message: generic };

  const raw = await createAndStoreToken({
    audience: "customer",
    subjectId: customer.id,
    contact: customer.phone,
    channel: "whatsapp",
  });
  const link = resetLink("customer", raw);
  const settings = await getAppSettings();
  const body = [
    `Hi ${customer.name || "there"},`,
    ``,
    `Reset your ${settings.siteName || "Table Theory"} password with this link (valid 1 hour):`,
    link,
    ``,
    `If you didn’t ask for this, ignore the message.`,
  ].join("\n");

  const result = await sendSystemWhatsapp({ recipient: customer.phone, body });
  if (result.status !== "sent") {
    console.error("[password-reset] WhatsApp not sent:", result.error);
    if (
      result.error?.includes("not configured") ||
      result.error?.includes("webhook") ||
      result.error === "log_only mode"
    ) {
      throw new Error(
        "WhatsApp reset could not be sent. Ask an admin to configure the WhatsApp webhook in Settings → Alerts (and turn off log-only).",
      );
    }
  }

  return { ok: true as const, message: generic };
}

export async function resetPasswordWithToken(input: {
  audience: ResetAudience;
  token: string;
  newPassword: string;
}) {
  await ensurePasswordResetTable();
  assertPasswordStrength(input.newPassword);

  const raw = (input.token || "").trim();
  if (raw.length < 32) throw new Error("This reset link is invalid or has expired.");

  const rows = await queryRows<TokenRow>(
    `SELECT * FROM password_reset_tokens
     WHERE token_hash = :hash AND audience = :audience
     LIMIT 1`,
    { hash: hashToken(raw), audience: input.audience },
  );
  const row = rows[0];
  if (!row || row.used_at) {
    throw new Error("This reset link is invalid or has already been used.");
  }
  const expiresAt = new Date(row.expires_at).getTime();
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    throw new Error("This reset link has expired. Request a new one.");
  }

  const hash = await bcrypt.hash(input.newPassword, 10);
  if (input.audience === "customer") {
    await execute(`UPDATE customers SET password_hash = :hash WHERE id = :id`, {
      hash,
      id: row.subject_id,
    });
  } else {
    await execute(
      `UPDATE staff_users SET password_hash = :hash WHERE id = :id AND active = 1`,
      { hash, id: row.subject_id },
    );
  }

  await execute(`UPDATE password_reset_tokens SET used_at = NOW() WHERE id = :id`, {
    id: row.id,
  });
  await execute(
    `UPDATE password_reset_tokens SET used_at = NOW()
     WHERE audience = :audience AND subject_id = :sid AND used_at IS NULL`,
    { audience: input.audience, sid: row.subject_id },
  );

  return { ok: true as const };
}
