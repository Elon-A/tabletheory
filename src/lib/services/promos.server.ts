import type { RowDataPacket } from "mysql2";
import { execute, queryOne, queryRows } from "../db.server";
import { computeDiscount, type DiscountType, type PromoRecord } from "../types";

type PromoRow = RowDataPacket & {
  id: number;
  code: string;
  discount_type: DiscountType;
  discount_value: string | number;
  uses: number;
  max_uses: number | null;
  active: number;
  starts_at: string | null;
  expires_at: string | null;
};

function mapPromo(row: PromoRow): PromoRecord {
  return {
    id: row.id,
    code: row.code,
    discountType: row.discount_type,
    discountValue: Number(row.discount_value),
    uses: row.uses,
    maxUses: row.max_uses,
    active: Boolean(row.active),
    startsAt: row.starts_at,
    expiresAt: row.expires_at,
  };
}

export async function listPromotions(): Promise<PromoRecord[]> {
  const rows = await queryRows<PromoRow>(
    `SELECT * FROM promotions ORDER BY created_at DESC`,
  );
  return rows.map(mapPromo);
}

export async function getPromoByCode(code: string): Promise<PromoRecord | null> {
  const row = await queryOne<PromoRow>(
    `SELECT * FROM promotions WHERE UPPER(code) = UPPER(:code)`,
    { code: code.trim() },
  );
  return row ? mapPromo(row) : null;
}

export async function validatePromoForCheckout(code: string, subtotal: number) {
  const promo = await getPromoByCode(code);
  if (!promo) return { ok: false as const, error: "Promo code not found." };
  if (!promo.active) return { ok: false as const, error: "This promo is paused." };
  if (promo.maxUses != null && promo.uses >= promo.maxUses) {
    return { ok: false as const, error: "This promo has reached its usage limit." };
  }
  const today = new Date().toISOString().slice(0, 10);
  if (promo.startsAt && promo.startsAt > today) {
    return { ok: false as const, error: "This promo is not active yet." };
  }
  if (promo.expiresAt && promo.expiresAt < today) {
    return { ok: false as const, error: "This promo has expired." };
  }
  const discountAmount = computeDiscount(subtotal, promo);
  if (discountAmount <= 0) {
    return { ok: false as const, error: "Promo does not apply to this order." };
  }
  return { ok: true as const, promo, discountAmount };
}

export async function createPromotion(input: {
  code: string;
  discountType: DiscountType;
  discountValue: number;
  maxUses?: number | null;
  expiresAt?: string | null;
  active?: boolean;
}) {
  const code = input.code.trim().toUpperCase();
  if (!code) throw new Error("Promo code is required.");
  if (input.discountValue <= 0) throw new Error("Discount value must be greater than zero.");
  if (input.discountType === "percent" && input.discountValue > 100) {
    throw new Error("Percentage discount cannot exceed 100.");
  }

  const result = await execute(
    `INSERT INTO promotions (code, discount_type, discount_value, max_uses, active, expires_at)
     VALUES (:code, :discountType, :discountValue, :maxUses, :active, :expiresAt)`,
    {
      code,
      discountType: input.discountType,
      discountValue: input.discountValue,
      maxUses: input.maxUses ?? null,
      active: input.active === false ? 0 : 1,
      expiresAt: input.expiresAt || null,
    },
  );
  const row = await queryOne<PromoRow>(`SELECT * FROM promotions WHERE id = :id`, {
    id: result.insertId,
  });
  return row ? mapPromo(row) : null;
}

export async function setPromotionActive(id: number, active: boolean) {
  await execute(`UPDATE promotions SET active = :active WHERE id = :id`, {
    id,
    active: active ? 1 : 0,
  });
}

/**
 * Atomically reserve one use of a promo. Returns false if another checkout took the last use
 * between validation and placement (prevents overshooting max_uses).
 */
export async function claimPromoUse(code: string): Promise<boolean> {
  const res = await execute(
    `UPDATE promotions SET uses = uses + 1
     WHERE UPPER(code) = UPPER(:code) AND active = 1
       AND (max_uses IS NULL OR uses < max_uses)`,
    { code },
  );
  return Number(res.affectedRows ?? 0) > 0;
}

/** Give a promo use back (order could not be completed). */
export async function releasePromoUse(code: string) {
  await execute(
    `UPDATE promotions SET uses = GREATEST(uses - 1, 0) WHERE UPPER(code) = UPPER(:code)`,
    { code },
  );
}

/** @deprecated use claimPromoUse */
export async function incrementPromoUses(code: string) {
  await claimPromoUse(code);
}
