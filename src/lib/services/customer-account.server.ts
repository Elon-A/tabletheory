import bcrypt from "bcryptjs";
import type { RowDataPacket } from "mysql2";
import { execute, queryOne } from "../db.server";
import type { CustomerAuthUser } from "../customer-auth.server";

export type CustomerProfile = {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  preferredLocationId: number | null;
  addressDetail: string | null;
  hasPassword: boolean;
  googleLinked: boolean;
  facebookLinked: boolean;
  instagramLinked: boolean;
  /** Non-cancelled daily orders attributed to this customer */
  orderCount: number;
};

type AccountRow = RowDataPacket & {
  id: number;
  name: string | null;
  phone: string | null;
  email: string | null;
  password_hash: string | null;
  google_id: string | null;
  facebook_id: string | null;
  instagram_id: string | null;
  preferred_location_id: number | null;
  address_detail: string | null;
  blocked: number;
  blocked_reason: string | null;
};

function normalizePhone(phone: string) {
  return phone.replace(/\s+/g, "").trim();
}

function mapProfile(row: AccountRow, orderCount = 0): CustomerProfile {
  return {
    id: row.id,
    name: row.name?.trim() || "Guest",
    phone: row.phone,
    email: row.email,
    preferredLocationId: row.preferred_location_id,
    addressDetail: row.address_detail,
    hasPassword: Boolean(row.password_hash),
    googleLinked: Boolean(row.google_id),
    facebookLinked: Boolean(row.facebook_id),
    instagramLinked: Boolean(row.instagram_id),
    orderCount,
  };
}

function toAuthUser(row: AccountRow): CustomerAuthUser {
  return {
    customerId: row.id,
    name: row.name?.trim() || "Guest",
    phone: row.phone,
    email: row.email,
  };
}

const ACCOUNT_SELECT = `SELECT id, name, phone, email, password_hash, google_id, facebook_id, instagram_id,
  preferred_location_id, address_detail,
  COALESCE(blocked, 0) AS blocked, blocked_reason
 FROM customers`;

export async function ensureCustomerAccountColumns() {
  const alters = [
    `ALTER TABLE customers ADD COLUMN password_hash VARCHAR(255) NULL`,
    `ALTER TABLE customers ADD COLUMN preferred_location_id INT UNSIGNED NULL`,
    `ALTER TABLE customers ADD COLUMN address_detail VARCHAR(255) NULL`,
    `ALTER TABLE customers ADD COLUMN google_id VARCHAR(64) NULL`,
    `ALTER TABLE customers ADD COLUMN facebook_id VARCHAR(64) NULL`,
    `ALTER TABLE customers ADD COLUMN instagram_id VARCHAR(64) NULL`,
    `ALTER TABLE customers MODIFY phone VARCHAR(32) NULL`,
  ];
  for (const sql of alters) {
    try {
      await execute(sql);
    } catch {
      /* already exists / already modified */
    }
  }
  for (const idx of [
    `CREATE UNIQUE INDEX uq_customers_google_id ON customers (google_id)`,
    `CREATE UNIQUE INDEX uq_customers_facebook_id ON customers (facebook_id)`,
    `CREATE UNIQUE INDEX uq_customers_instagram_id ON customers (instagram_id)`,
  ]) {
    try {
      await execute(idx);
    } catch {
      /* already exists */
    }
  }
}

async function getAccountById(id: number) {
  await ensureCustomerAccountColumns();
  return queryOne<AccountRow>(`${ACCOUNT_SELECT} WHERE id = :id`, { id });
}

async function getAccountByPhone(phone: string) {
  await ensureCustomerAccountColumns();
  return queryOne<AccountRow>(`${ACCOUNT_SELECT} WHERE phone = :phone`, {
    phone: normalizePhone(phone),
  });
}

async function getAccountByGoogleId(googleId: string) {
  await ensureCustomerAccountColumns();
  return queryOne<AccountRow>(`${ACCOUNT_SELECT} WHERE google_id = :googleId`, {
    googleId,
  });
}

async function getAccountByEmail(email: string) {
  await ensureCustomerAccountColumns();
  return queryOne<AccountRow>(
    `${ACCOUNT_SELECT} WHERE LOWER(email) = LOWER(:email) ORDER BY id ASC LIMIT 1`,
    { email: email.trim() },
  );
}

export async function getCustomerProfile(customerId: number): Promise<CustomerProfile | null> {
  const row = await getAccountById(customerId);
  if (!row) return null;
  const countRow = await queryOne<RowDataPacket & { c: number }>(
    `SELECT COUNT(*) AS c FROM orders
     WHERE customer_id = :id AND status <> 'cancelled'`,
    { id: customerId },
  );
  return mapProfile(row, Number(countRow?.c ?? 0));
}

export async function registerCustomerAccount(input: {
  name: string;
  phone: string;
  email?: string;
  password: string;
  /** Recent order number required to claim a guest phone that already has orders */
  claimOrderNo?: string;
}): Promise<CustomerAuthUser> {
  await ensureCustomerAccountColumns();
  const { assertPasswordStrength } = await import("../security.server");
  const name = input.name.trim().slice(0, 120);
  const phone = normalizePhone(input.phone);
  const email = input.email?.trim().toLowerCase() || null;
  const password = input.password;

  if (name.length < 2) throw new Error("Please enter your name.");
  if (phone.length < 7) throw new Error("Please enter a valid phone number.");
  assertPasswordStrength(password);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Please enter a valid email.");
  }

  const existing = await getAccountByPhone(phone);
  if (existing?.password_hash) {
    throw new Error("An account with this phone already exists. Please sign in.");
  }

  const hash = await bcrypt.hash(password, 10);

  if (existing) {
    // Guest / OAuth-only row — require proof of ownership via a matching order number
    const claimNo = (input.claimOrderNo ?? "").trim();
    if (!claimNo) {
      throw new Error(
        "This phone already has guest orders. Enter a recent order number (e.g. TT-…) to claim the account.",
      );
    }
    const order = await queryOne<RowDataPacket & { id: number }>(
      `SELECT id FROM orders
       WHERE order_no = :orderNo AND phone = :phone
       ORDER BY id DESC LIMIT 1`,
      { orderNo: claimNo, phone },
    );
    if (!order) {
      throw new Error("That order number does not match this phone. Check and try again.");
    }

    await execute(
      `UPDATE customers SET
         name = :name,
         email = COALESCE(:email, email),
         password_hash = :hash
       WHERE id = :id`,
      { id: existing.id, name, email, hash },
    );
    const updated = await getAccountById(existing.id);
    if (!updated) throw new Error("Could not create account.");
    if (updated.blocked) {
      throw new Error(
        updated.blocked_reason?.trim() || "This number is blocked from ordering.",
      );
    }
    return toAuthUser(updated);
  }

  const result = await execute(
    `INSERT INTO customers (name, phone, email, password_hash)
     VALUES (:name, :phone, :email, :hash)`,
    { name, phone, email, hash },
  );
  const created = await getAccountById(result.insertId);
  if (!created) throw new Error("Could not create account.");
  return toAuthUser(created);
}

export async function authenticateCustomer(
  identifier: string,
  password: string,
): Promise<CustomerAuthUser | null> {
  await ensureCustomerAccountColumns();
  const raw = identifier.trim();
  if (!raw || !password) return null;

  const looksLikeEmail = raw.includes("@");
  const row = looksLikeEmail
    ? await queryOne<AccountRow>(
        `${ACCOUNT_SELECT}
         WHERE LOWER(email) = LOWER(:email) AND password_hash IS NOT NULL
         ORDER BY id ASC LIMIT 1`,
        { email: raw },
      )
    : await getAccountByPhone(raw);

  if (!row?.password_hash) return null;
  const ok = await bcrypt.compare(password, row.password_hash);
  if (!ok) return null;
  if (row.blocked) {
    throw new Error(
      row.blocked_reason?.trim() || "This account is blocked from ordering.",
    );
  }
  return toAuthUser(row);
}

export async function upsertCustomerFromGoogle(input: {
  googleId: string;
  email: string;
  name: string;
}): Promise<CustomerAuthUser> {
  await ensureCustomerAccountColumns();
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim().slice(0, 120) || "Guest";

  const byGoogle = await getAccountByGoogleId(input.googleId);
  if (byGoogle) {
    if (byGoogle.blocked) {
      throw new Error(
        byGoogle.blocked_reason?.trim() || "This account is blocked from ordering.",
      );
    }
    await execute(
      `UPDATE customers SET
         name = COALESCE(NULLIF(:name, ''), name),
         email = :email
       WHERE id = :id`,
      { id: byGoogle.id, name, email },
    );
    const updated = await getAccountById(byGoogle.id);
    if (!updated) throw new Error("Could not sign in with Google.");
    return toAuthUser(updated);
  }

  const byEmail = await getAccountByEmail(email);
  if (byEmail) {
    if (byEmail.blocked) {
      throw new Error(
        byEmail.blocked_reason?.trim() || "This account is blocked from ordering.",
      );
    }
    if (byEmail.password_hash) {
      throw new Error(
        "An account with this email already exists. Sign in with your password first.",
      );
    }
    if (byEmail.google_id && byEmail.google_id !== input.googleId) {
      throw new Error("This email is linked to a different Google account.");
    }
    await execute(
      `UPDATE customers SET
         google_id = :googleId,
         name = COALESCE(NULLIF(:name, ''), name),
         email = :email
       WHERE id = :id`,
      { id: byEmail.id, googleId: input.googleId, name, email },
    );
    const linked = await getAccountById(byEmail.id);
    if (!linked) throw new Error("Could not sign in with Google.");
    return toAuthUser(linked);
  }

  const result = await execute(
    `INSERT INTO customers (name, phone, email, google_id)
     VALUES (:name, NULL, :email, :googleId)`,
    { name, email, googleId: input.googleId },
  );
  const created = await getAccountById(result.insertId);
  if (!created) throw new Error("Could not create account.");
  return toAuthUser(created);
}

export async function upsertCustomerFromMeta(input: {
  provider: "facebook" | "instagram";
  providerId: string;
  email: string | null;
  name: string;
}): Promise<CustomerAuthUser> {
  await ensureCustomerAccountColumns();
  const name = input.name.trim().slice(0, 120) || "Guest";
  const email = input.email?.trim().toLowerCase() || null;
  const idCol = input.provider === "facebook" ? "facebook_id" : "instagram_id";
  const label = input.provider === "facebook" ? "Facebook" : "Instagram";

  const byProvider = await queryOne<AccountRow>(
    `${ACCOUNT_SELECT} WHERE ${idCol} = :providerId`,
    { providerId: input.providerId },
  );
  if (byProvider) {
    if (byProvider.blocked) {
      throw new Error(
        byProvider.blocked_reason?.trim() || "This account is blocked from ordering.",
      );
    }
    await execute(
      `UPDATE customers SET
         name = COALESCE(NULLIF(:name, ''), name),
         email = COALESCE(:email, email)
       WHERE id = :id`,
      { id: byProvider.id, name, email },
    );
    const updated = await getAccountById(byProvider.id);
    if (!updated) throw new Error(`Could not sign in with ${label}.`);
    return toAuthUser(updated);
  }

  // Do not auto-link Meta accounts by email — Facebook emails are often unverified.
  // Only match by provider id (above) or create a new customer row.

  const result = await execute(
    `INSERT INTO customers (name, phone, email, ${idCol})
     VALUES (:name, NULL, :email, :providerId)`,
    { name, email, providerId: input.providerId },
  );
  const created = await getAccountById(result.insertId);
  if (!created) throw new Error("Could not create account.");
  return toAuthUser(created);
}

export async function updateCustomerProfile(
  customerId: number,
  input: {
    name: string;
    phone: string;
    email?: string | null;
    preferredLocationId?: number | null;
    addressDetail?: string | null;
  },
): Promise<CustomerProfile> {
  await ensureCustomerAccountColumns();
  const name = input.name.trim().slice(0, 120);
  const phone = normalizePhone(input.phone);
  const email = input.email?.trim().toLowerCase() || null;
  const addressDetail = input.addressDetail?.trim().slice(0, 255) || null;
  const preferredLocationId = input.preferredLocationId ?? null;

  if (name.length < 2) throw new Error("Please enter your name.");
  if (phone.length < 7) throw new Error("Please enter a valid phone number.");

  const other = await queryOne<RowDataPacket>(
    `SELECT id FROM customers WHERE phone = :phone AND id <> :id LIMIT 1`,
    { phone, id: customerId },
  );
  if (other) throw new Error("That phone number is already used by another account.");

  await execute(
    `UPDATE customers SET
       name = :name,
       phone = :phone,
       email = :email,
       preferred_location_id = :preferredLocationId,
       address_detail = :addressDetail
     WHERE id = :id`,
    {
      id: customerId,
      name,
      phone,
      email,
      preferredLocationId,
      addressDetail,
    },
  );

  const updated = await getAccountById(customerId);
  if (!updated) throw new Error("Account not found.");
  const profile = await getCustomerProfile(customerId);
  if (!profile) throw new Error("Account not found.");
  return profile;
}

export async function saveCustomerDeliveryPrefs(
  customerId: number,
  locationId: number,
  addressDetail: string,
) {
  await ensureCustomerAccountColumns();
  await execute(
    `UPDATE customers SET
       preferred_location_id = :locationId,
       address_detail = :addressDetail
     WHERE id = :id`,
    {
      id: customerId,
      locationId,
      addressDetail: addressDetail.trim().slice(0, 255),
    },
  );
}

/** When placing an order while signed in, keep one customer row and attach phone. */
export async function attachOrderIdentityToCustomer(
  customerId: number,
  input: { name: string; phone: string; email?: string | null },
) {
  await ensureCustomerAccountColumns();
  const phone = normalizePhone(input.phone);
  const email = input.email?.trim() || null;
  const name = input.name.trim().slice(0, 120);

  const other = await queryOne<RowDataPacket & { id: number }>(
    `SELECT id FROM customers WHERE phone = :phone AND id <> :id LIMIT 1`,
    { phone, id: customerId },
  );
  if (other) {
    throw new Error(
      "That phone number belongs to another account. Sign in with that account, or use a different number.",
    );
  }

  await execute(
    `UPDATE customers SET
       name = COALESCE(NULLIF(:name, ''), name),
       phone = :phone,
       email = COALESCE(:email, email)
     WHERE id = :id`,
    { id: customerId, name, phone, email },
  );

  return queryOne<
    RowDataPacket & {
      id: number;
      blocked: number;
      force_prepaid: number;
      blocked_reason: string | null;
    }
  >(
    `SELECT id, COALESCE(blocked, 0) AS blocked, COALESCE(force_prepaid, 0) AS force_prepaid, blocked_reason
     FROM customers WHERE id = :id`,
    { id: customerId },
  );
}

export async function changeCustomerPassword(
  customerId: number,
  currentPassword: string,
  newPassword: string,
) {
  const { assertPasswordStrength } = await import("../security.server");
  const { revokeApiTokensForSubject } = await import("./delivery.server");
  assertPasswordStrength(newPassword);
  const row = await getAccountById(customerId);
  if (!row) throw new Error("Account not found.");
  if (!row.password_hash) {
    throw new Error("No password is set on this account yet. Use “Set a password” instead.");
  }
  const ok = await bcrypt.compare(currentPassword, row.password_hash);
  if (!ok) throw new Error("Current password is incorrect.");
  const hash = await bcrypt.hash(newPassword, 10);
  await execute(`UPDATE customers SET password_hash = :hash WHERE id = :id`, {
    id: customerId,
    hash,
  });
  await revokeApiTokensForSubject("customer", customerId).catch(() => undefined);
  return { ok: true as const };
}

/** Allow Google-only users to set a password (no current password required). */
export async function setCustomerPasswordIfMissing(customerId: number, newPassword: string) {
  const { assertPasswordStrength } = await import("../security.server");
  const { revokeApiTokensForSubject } = await import("./delivery.server");
  assertPasswordStrength(newPassword);
  const row = await getAccountById(customerId);
  if (!row) throw new Error("Account not found.");
  if (row.password_hash) throw new Error("A password is already set. Use change password instead.");
  const hash = await bcrypt.hash(newPassword, 10);
  await execute(`UPDATE customers SET password_hash = :hash WHERE id = :id`, {
    id: customerId,
    hash,
  });
  await revokeApiTokensForSubject("customer", customerId).catch(() => undefined);
  return { ok: true as const };
}
