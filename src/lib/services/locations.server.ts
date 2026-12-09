import type { RowDataPacket } from "mysql2";
import { execute, queryOne, queryRows } from "../db.server";
import type { DeliveryLocationRecord } from "../types";

type LocationRow = RowDataPacket & {
  id: number;
  name: string;
  active: number;
  sort_order: number;
  delivery_fee?: string | number | null;
};

function mapLocation(row: LocationRow): DeliveryLocationRecord {
  return {
    id: row.id,
    name: row.name,
    active: Boolean(row.active),
    sortOrder: row.sort_order,
    deliveryFee: Number(row.delivery_fee ?? 0),
  };
}

export async function listDeliveryLocations(opts?: {
  activeOnly?: boolean;
}): Promise<DeliveryLocationRecord[]> {
  const rows = await queryRows<LocationRow>(
    `SELECT * FROM delivery_locations
     WHERE (:activeOnly = 0 OR active = 1)
     ORDER BY sort_order ASC, name ASC`,
    { activeOnly: opts?.activeOnly ? 1 : 0 },
  );
  return rows.map(mapLocation);
}

export async function getDeliveryLocation(id: number) {
  const row = await queryOne<LocationRow>(`SELECT * FROM delivery_locations WHERE id = :id`, {
    id,
  });
  return row ? mapLocation(row) : null;
}

export async function createDeliveryLocation(name: string, deliveryFee = 0) {
  const trimmed = name.trim();
  if (trimmed.length < 2) throw new Error("Location name is too short.");
  const fee = Math.max(0, Number(deliveryFee) || 0);
  const max = await queryOne<RowDataPacket & { m: number | null }>(
    `SELECT MAX(sort_order) AS m FROM delivery_locations`,
  );
  const sortOrder = Number(max?.m ?? 0) + 1;
  const result = await execute(
    `INSERT INTO delivery_locations (name, active, sort_order, delivery_fee)
     VALUES (:name, 1, :sortOrder, :deliveryFee)`,
    { name: trimmed, sortOrder, deliveryFee: fee },
  );
  return getDeliveryLocation(result.insertId);
}

export async function updateDeliveryLocation(input: {
  id: number;
  name?: string;
  active?: boolean;
  sortOrder?: number;
  deliveryFee?: number;
}) {
  const current = await getDeliveryLocation(input.id);
  if (!current) throw new Error("Location not found.");
  const fee =
    input.deliveryFee === undefined
      ? current.deliveryFee
      : Math.max(0, Number(input.deliveryFee) || 0);
  await execute(
    `UPDATE delivery_locations SET
       name = :name,
       active = :active,
       sort_order = :sortOrder,
       delivery_fee = :deliveryFee
     WHERE id = :id`,
    {
      id: input.id,
      name: input.name?.trim() || current.name,
      active: input.active === undefined ? (current.active ? 1 : 0) : input.active ? 1 : 0,
      sortOrder: input.sortOrder ?? current.sortOrder,
      deliveryFee: fee,
    },
  );
  return getDeliveryLocation(input.id);
}

export async function deleteDeliveryLocation(id: number) {
  await execute(`DELETE FROM delivery_locations WHERE id = :id`, { id });
  return { ok: true };
}
