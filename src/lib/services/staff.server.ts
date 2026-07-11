import bcrypt from "bcryptjs";
import type { RowDataPacket } from "mysql2";
import { execute, queryOne, queryRows } from "../db.server";
import { canManageStaffTarget } from "../auth.server";
import { assertPasswordStrength } from "../security.server";
import type { StaffRecord, StaffRole } from "../types";
import { revokeApiTokensForSubject } from "./delivery.server";

type StaffRow = RowDataPacket & {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: StaffRole;
  active: number;
  last_active_at: string | null;
};

function mapStaff(row: StaffRow): StaffRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    active: Boolean(row.active),
    lastActive: row.last_active_at,
  };
}

export async function authenticateStaff(email: string, password: string) {
  const row = await queryOne<StaffRow>(
    `SELECT * FROM staff_users WHERE LOWER(email) = LOWER(:email) AND active = 1`,
    { email: email.trim() },
  );
  if (!row) return null;
  const ok = await bcrypt.compare(password, row.password_hash);
  if (!ok) return null;
  await execute(`UPDATE staff_users SET last_active_at = NOW() WHERE id = :id`, { id: row.id });
  return mapStaff(row);
}

export async function listStaff(): Promise<StaffRecord[]> {
  const rows = await queryRows<StaffRow>(
    `SELECT * FROM staff_users ORDER BY role ASC, name ASC`,
  );
  return rows.map(mapStaff);
}

export async function createStaffMember(input: {
  name: string;
  email: string;
  password: string;
  role?: StaffRole;
}) {
  assertPasswordStrength(input.password);
  const hash = await bcrypt.hash(input.password, 10);
  const result = await execute(
    `INSERT INTO staff_users (name, email, password_hash, role, active)
     VALUES (:name, :email, :hash, :role, 1)`,
    {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      hash,
      role: input.role ?? "staff",
    },
  );
  const row = await queryOne<StaffRow>(`SELECT * FROM staff_users WHERE id = :id`, {
    id: result.insertId,
  });
  return row ? mapStaff(row) : null;
}

export async function setStaffActive(
  id: number,
  active: boolean,
  actor?: { role: StaffRole; userId: number },
) {
  const row = await queryOne<StaffRow>(`SELECT * FROM staff_users WHERE id = :id`, { id });
  if (!row) throw new Error("Staff member not found.");
  if (actor && !canManageStaffTarget(actor.role, row.role)) {
    throw new Error("You do not have permission to change this account.");
  }
  if (row.role === "admin" && !active) {
    const admins = await queryOne<RowDataPacket & { cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM staff_users WHERE role = 'admin' AND active = 1 AND id <> :id`,
      { id },
    );
    if (Number(admins?.cnt ?? 0) < 1) {
      throw new Error("Cannot deactivate the last active admin.");
    }
  }
  await execute(`UPDATE staff_users SET active = :active WHERE id = :id`, {
    id,
    active: active ? 1 : 0,
  });
  if (!active) {
    await revokeApiTokensForSubject("staff", id).catch(() => undefined);
  }
  const updated = await queryOne<StaffRow>(`SELECT * FROM staff_users WHERE id = :id`, { id });
  return updated ? mapStaff(updated) : null;
}

/** Admin/manager resets another user's password (no current-password check). */
export async function adminResetPassword(
  id: number,
  newPassword: string,
  actor: { role: StaffRole; userId: number },
) {
  assertPasswordStrength(newPassword);
  const row = await queryOne<StaffRow>(`SELECT * FROM staff_users WHERE id = :id`, { id });
  if (!row) throw new Error("Staff member not found.");
  if (!canManageStaffTarget(actor.role, row.role)) {
    throw new Error("You do not have permission to reset this account's password.");
  }
  const hash = await bcrypt.hash(newPassword, 10);
  const result = await execute(
    `UPDATE staff_users SET password_hash = :hash WHERE id = :id`,
    { id, hash },
  );
  if (result.affectedRows === 0) throw new Error("Staff member not found.");
  await revokeApiTokensForSubject("staff", id).catch(() => undefined);
  return { ok: true };
}

/** Logged-in user updates their display name. */
export async function updateOwnProfile(userId: number, name: string) {
  const trimmed = name.trim().slice(0, 120);
  if (trimmed.length < 2) throw new Error("Please enter your full name.");
  const row = await queryOne<StaffRow>(`SELECT * FROM staff_users WHERE id = :id`, {
    id: userId,
  });
  if (!row) throw new Error("Account not found.");
  await execute(`UPDATE staff_users SET name = :name WHERE id = :id`, {
    id: userId,
    name: trimmed,
  });
  const updated = await queryOne<StaffRow>(`SELECT * FROM staff_users WHERE id = :id`, {
    id: userId,
  });
  return updated ? mapStaff(updated) : null;
}

/** Logged-in user changes their own password. */
export async function changeOwnPassword(
  userId: number,
  currentPassword: string,
  newPassword: string,
) {
  assertPasswordStrength(newPassword);
  const row = await queryOne<StaffRow>(`SELECT * FROM staff_users WHERE id = :id`, {
    id: userId,
  });
  if (!row) throw new Error("Account not found.");
  const ok = await bcrypt.compare(currentPassword, row.password_hash);
  if (!ok) throw new Error("Current password is incorrect.");
  const hash = await bcrypt.hash(newPassword, 10);
  await execute(`UPDATE staff_users SET password_hash = :hash WHERE id = :id`, {
    id: userId,
    hash,
  });
  await revokeApiTokensForSubject("staff", userId).catch(() => undefined);
  return { ok: true };
}
