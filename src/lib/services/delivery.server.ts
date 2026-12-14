import { createHash, randomBytes } from "node:crypto";
import type { RowDataPacket } from "mysql2";
import { execute, queryOne, queryRows } from "../db.server";
import { notifyOrderStatusChange } from "./notifications.server";
import { getAppSettings } from "./settings.server";
import type { DeliveryOrderRecord, OrderStatus, PaymentMethod } from "../types";

async function emailCustomerStatus(order: DeliveryOrderRecord | null) {
  if (!order) return;
  // email omitted → resolved from the order's checkout email, then the customer account
  await notifyOrderStatusChange({
    orderNo: order.orderNo,
    customerName: order.customerName,
    mealTitle: order.mealTitle,
    status: order.status,
    total: order.total,
  });
}

export type { DeliveryOrderRecord };

export async function ensureDeliveryColumns() {
  const alters = [
    `ALTER TABLE staff_users MODIFY role ENUM('admin','manager','staff','kitchen','rider') NOT NULL DEFAULT 'staff'`,
    `ALTER TABLE orders ADD COLUMN rider_id INT UNSIGNED NULL`,
    `ALTER TABLE orders ADD COLUMN rider_assigned_at DATETIME NULL`,
    `ALTER TABLE orders ADD COLUMN rider_picked_up_at DATETIME NULL`,
    `ALTER TABLE orders ADD COLUMN delivered_at DATETIME NULL`,
    `ALTER TABLE orders ADD COLUMN rider_lat DECIMAL(10,7) NULL`,
    `ALTER TABLE orders ADD COLUMN rider_lng DECIMAL(10,7) NULL`,
    `ALTER TABLE orders ADD COLUMN rider_location_at DATETIME NULL`,
    `ALTER TABLE orders ADD COLUMN claimed_by INT UNSIGNED NULL`,
    `ALTER TABLE orders ADD COLUMN claimed_at DATETIME NULL`,
    `ALTER TABLE delivery_locations ADD COLUMN lat DECIMAL(10,7) NULL`,
    `ALTER TABLE delivery_locations ADD COLUMN lng DECIMAL(10,7) NULL`,
    `CREATE TABLE IF NOT EXISTS api_tokens (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      token_hash VARCHAR(64) NOT NULL,
      subject_type ENUM('staff','customer') NOT NULL,
      subject_id INT UNSIGNED NOT NULL,
      label VARCHAR(80) NULL,
      expires_at DATETIME NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_api_tokens_hash (token_hash),
      KEY idx_api_tokens_subject (subject_type, subject_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    `CREATE TABLE IF NOT EXISTS order_staff_notes (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      order_id INT UNSIGNED NOT NULL,
      staff_id INT UNSIGNED NULL,
      staff_name VARCHAR(120) NOT NULL,
      body TEXT NOT NULL,
      kind ENUM('note','call','claim','release') NOT NULL DEFAULT 'note',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      KEY idx_order_notes_order (order_id),
      KEY idx_order_notes_created (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  ];
  for (const sql of alters) {
    try {
      await execute(sql);
    } catch {
      /* exists */
    }
  }
}

type DeliveryOrderRow = RowDataPacket & {
  id: number;
  order_no: string;
  customer_id: number | null;
  customer_name: string;
  phone: string;
  address: string;
  meal_id: number | null;
  meal_title: string;
  service_date: string;
  quantity: number;
  unit_price: string | number;
  subtotal: string | number;
  discount_amount: string | number;
  delivery_fee?: string | number | null;
  total: string | number;
  currency_code: string;
  promo_code: string | null;
  payment_method: PaymentMethod;
  status: OrderStatus;
  placed_at: string;
  prior_orders: number;
  call_confirmed?: number;
  call_confirmed_at?: string | null;
  call_notes?: string | null;
  payment_received?: number;
  payment_received_at?: string | null;
  delivery_location_id?: number | null;
  address_detail?: string | null;
  notes?: string | null;
  rider_id?: number | null;
  rider_assigned_at?: string | null;
  rider_picked_up_at?: string | null;
  delivered_at?: string | null;
  rider_lat?: string | number | null;
  rider_lng?: string | number | null;
  rider_location_at?: string | null;
  rider_name?: string | null;
  dest_lat?: string | number | null;
  dest_lng?: string | number | null;
  location_name?: string | null;
  claimed_by?: number | null;
  claimed_at?: string | Date | null;
  claimed_by_name?: string | null;
};

function mapDeliveryOrder(row: DeliveryOrderRow, requireCallForCodNew: boolean): DeliveryOrderRecord {
  const isNewCustomer = Number(row.prior_orders ?? 0) === 0;
  const callConfirmed = Boolean(row.call_confirmed);
  const needsCallBeforeConfirm =
    requireCallForCodNew &&
    row.payment_method === "cod" &&
    isNewCustomer &&
    !callConfirmed;

  return {
    id: row.id,
    orderNo: row.order_no,
    customerId: row.customer_id,
    customerName: row.customer_name,
    phone: row.phone,
    address: row.address,
    mealId: row.meal_id,
    mealTitle: row.meal_title,
    serviceDate: row.service_date,
    quantity: row.quantity,
    unitPrice: Number(row.unit_price),
    subtotal: Number(row.subtotal),
    discountAmount: Number(row.discount_amount),
    deliveryFee: Number(row.delivery_fee ?? 0),
    total: Number(row.total),
    currencyCode: row.currency_code,
    promoCode: row.promo_code,
    payment: row.payment_method,
    status: row.status,
    isNewCustomer,
    callConfirmed,
    callConfirmedAt: row.call_confirmed_at ?? null,
    callNotes: row.call_notes ?? null,
    needsCallBeforeConfirm,
    paymentReceived: Boolean(row.payment_received),
    paymentReceivedAt: row.payment_received_at ?? null,
    deliveryLocationId: row.delivery_location_id ?? null,
    addressDetail: row.address_detail ?? null,
    notes: row.notes ?? null,
    placedAt: row.placed_at,
    riderId: row.rider_id ?? null,
    riderName: row.rider_name ?? null,
    riderAssignedAt: row.rider_assigned_at ?? null,
    riderPickedUpAt: row.rider_picked_up_at ?? null,
    deliveredAt: row.delivered_at ?? null,
    riderLat: row.rider_lat != null ? Number(row.rider_lat) : null,
    riderLng: row.rider_lng != null ? Number(row.rider_lng) : null,
    riderLocationAt: row.rider_location_at ?? null,
    destinationLat: row.dest_lat != null ? Number(row.dest_lat) : null,
    destinationLng: row.dest_lng != null ? Number(row.dest_lng) : null,
    locationName: row.location_name ?? null,
    claimedBy: row.claimed_by ?? null,
    claimedByName: row.claimed_by_name ?? null,
    claimedAt:
      row.claimed_at == null
        ? null
        : typeof row.claimed_at === "string"
          ? row.claimed_at
          : new Date(row.claimed_at).toISOString(),
  };
}

const ORDER_SELECT = `SELECT o.*,
  s.name AS rider_name,
  claimer.name AS claimed_by_name,
  dl.name AS location_name,
  dl.lat AS dest_lat,
  dl.lng AS dest_lng,
  (SELECT COUNT(*) FROM orders o2
    WHERE o2.phone = o.phone AND o2.id < o.id AND o2.status <> 'cancelled') AS prior_orders
 FROM orders o
 LEFT JOIN staff_users s ON s.id = o.rider_id
 LEFT JOIN staff_users claimer ON claimer.id = o.claimed_by
 LEFT JOIN delivery_locations dl ON dl.id = o.delivery_location_id`;

export type OrderListParams = {
  status?: OrderStatus | "all" | "live" | "attention" | "pool" | "mine";
  q?: string;
  payment?: "all" | "cod" | "momo" | "card";
  serviceDate?: string;
  page?: number;
  pageSize?: number;
  /** Required for "mine" filter; also used for mine/pool counts */
  viewerStaffId?: number;
};

export type OrderListResult = {
  orders: DeliveryOrderRecord[];
  total: number;
  page: number;
  pageSize: number;
  counts: {
    all: number;
    live: number;
    attention: number;
    pool: number;
    mine: number;
    pending: number;
    confirmed: number;
    out_for_delivery: number;
    delivered: number;
    cancelled: number;
  };
};

function orderListWhere(params: OrderListParams) {
  const status = params.status ?? "all";
  const payment = params.payment ?? "all";
  const q = (params.q ?? "").trim();
  const serviceDate = (params.serviceDate ?? "").trim();
  const like = q ? `%${q}%` : "";

  const clauses: string[] = ["1=1"];
  const bind: Record<string, string | number> = {};

  if (status === "live") {
    clauses.push(`o.status IN ('pending','confirmed','out_for_delivery')`);
  } else if (status === "attention") {
    clauses.push(`(
      (o.status = 'pending' AND (
        (o.payment_method IN ('momo','card') AND COALESCE(o.payment_received, 0) = 0)
        OR (o.payment_method = 'cod' AND COALESCE(o.call_confirmed, 0) = 0)
      ))
      OR (o.status = 'confirmed')
    )`);
  } else if (status === "pool") {
    clauses.push(`o.status IN ('pending','confirmed')`);
    clauses.push(`o.claimed_by IS NULL`);
  } else if (status === "mine") {
    clauses.push(`o.claimed_by = :viewerStaffId`);
    bind.viewerStaffId = params.viewerStaffId ?? 0;
  } else if (status !== "all") {
    clauses.push(`o.status = :status`);
    bind.status = status;
  }

  if (payment !== "all") {
    clauses.push(`o.payment_method = :payment`);
    bind.payment = payment;
  }

  if (serviceDate) {
    clauses.push(`o.service_date = :serviceDate`);
    bind.serviceDate = serviceDate;
  }

  if (q) {
    clauses.push(`(
      o.order_no LIKE :q
      OR o.customer_name LIKE :q
      OR o.phone LIKE :q
      OR COALESCE(o.address, '') LIKE :q
      OR COALESCE(o.meal_title, '') LIKE :q
    )`);
    bind.q = like;
  }

  return { where: clauses.join(" AND "), bind };
}

let lastAbandonSweep = 0;

/**
 * Online-payment orders whose customer never finished paying stay "pending" forever and clutter
 * the kitchen queue. Cancel ones older than 2 hours (a late Pesapal/Flutterwave confirmation
 * still records the payment, so staff will see "paid + cancelled" and can reopen or refund).
 */
async function expireAbandonedOnlineOrders() {
  if (Date.now() - lastAbandonSweep < 5 * 60_000) return;
  lastAbandonSweep = Date.now();
  await execute(
    `UPDATE orders SET status = 'cancelled',
       notes = CONCAT(COALESCE(notes, ''), '\n[system] Online payment not completed within 2 hours.')
     WHERE status = 'pending' AND payment_method = 'card'
       AND COALESCE(payment_received, 0) = 0
       AND placed_at < DATE_SUB(NOW(), INTERVAL 2 HOUR)`,
  ).catch((err) => console.error("[orders] abandoned sweep failed", err));
}

export async function listDeliveryOrders(
  params: OrderListParams | OrderStatus | "all" = {},
): Promise<OrderListResult> {
  await ensureDeliveryColumns();
  await expireAbandonedOnlineOrders();
  const settings = await getAppSettings();
  const normalized: OrderListParams =
    typeof params === "string" ? { status: params } : (params ?? {});

  const page = Math.max(1, normalized.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, normalized.pageSize ?? 25));
  const offset = (page - 1) * pageSize;
  const { where, bind } = orderListWhere(normalized);

  const viewerId = normalized.viewerStaffId ?? 0;
  const [rows, totalRow, countRows] = await Promise.all([
    queryRows<DeliveryOrderRow>(
      `${ORDER_SELECT}
       WHERE ${where}
       ORDER BY o.placed_at DESC
       LIMIT ${pageSize} OFFSET ${offset}`,
      bind,
    ),
    queryOne<RowDataPacket & { n: number }>(`SELECT COUNT(*) AS n FROM orders o WHERE ${where}`, bind),
    queryRows<RowDataPacket & { bucket: string; n: number }>(
      `SELECT 'all' AS bucket, COUNT(*) AS n FROM orders
       UNION ALL
       SELECT 'live', COUNT(*) FROM orders WHERE status IN ('pending','confirmed','out_for_delivery')
       UNION ALL
       SELECT 'attention', COUNT(*) FROM orders WHERE
         (status = 'pending' AND (
           (payment_method IN ('momo','card') AND COALESCE(payment_received, 0) = 0)
           OR (payment_method = 'cod' AND COALESCE(call_confirmed, 0) = 0)
         ))
         OR status = 'confirmed'
       UNION ALL
       SELECT 'pool', COUNT(*) FROM orders
         WHERE status IN ('pending','confirmed') AND claimed_by IS NULL
       UNION ALL
       SELECT 'mine', COUNT(*) FROM orders WHERE claimed_by = :viewerId
       UNION ALL
       SELECT status, COUNT(*) FROM orders GROUP BY status`,
      { viewerId },
    ),
  ]);

  const counts = {
    all: 0,
    live: 0,
    attention: 0,
    pool: 0,
    mine: 0,
    pending: 0,
    confirmed: 0,
    out_for_delivery: 0,
    delivered: 0,
    cancelled: 0,
  };
  for (const row of countRows) {
    if (row.bucket in counts) {
      counts[row.bucket as keyof typeof counts] = Number(row.n);
    }
  }

  return {
    orders: rows.map((r) => mapDeliveryOrder(r, settings.requireCallForCodNew)),
    total: Number(totalRow?.n ?? 0),
    page,
    pageSize,
    counts,
  };
}

export async function getDeliveryOrderById(id: number) {
  await ensureDeliveryColumns();
  const settings = await getAppSettings();
  const row = await queryOne<DeliveryOrderRow>(`${ORDER_SELECT} WHERE o.id = :id`, { id });
  return row ? mapDeliveryOrder(row, settings.requireCallForCodNew) : null;
}

export async function getDeliveryOrderByNo(orderNo: string) {
  await ensureDeliveryColumns();
  const settings = await getAppSettings();
  const row = await queryOne<DeliveryOrderRow>(`${ORDER_SELECT} WHERE o.order_no = :orderNo`, {
    orderNo,
  });
  return row ? mapDeliveryOrder(row, settings.requireCallForCodNew) : null;
}

export async function listRiders() {
  await ensureDeliveryColumns();
  return queryRows<RowDataPacket & { id: number; name: string; email: string }>(
    `SELECT id, name, email FROM staff_users WHERE role = 'rider' AND active = 1 ORDER BY name ASC`,
  );
}

export async function assignRiderToOrder(orderId: number, riderId: number) {
  await ensureDeliveryColumns();
  const order = await getDeliveryOrderById(orderId);
  if (!order) throw new Error("Order not found.");
  if (order.status !== "confirmed" && order.status !== "out_for_delivery") {
    throw new Error("Assign a rider after the order is confirmed.");
  }
  const rider = await queryOne<RowDataPacket>(
    `SELECT id FROM staff_users WHERE id = :id AND role = 'rider' AND active = 1`,
    { id: riderId },
  );
  if (!rider) throw new Error("Rider not found.");
  await execute(
    `UPDATE orders SET rider_id = :riderId, rider_assigned_at = NOW() WHERE id = :id`,
    { id: orderId, riderId },
  );
  return getDeliveryOrderById(orderId);
}

export async function riderAcceptOrder(orderId: number, riderId: number) {
  await ensureDeliveryColumns();
  const order = await getDeliveryOrderById(orderId);
  if (!order) throw new Error("Order not found.");
  if (order.status !== "confirmed") throw new Error("Only confirmed orders can be accepted.");
  if (order.riderId && order.riderId !== riderId) {
    throw new Error("Another rider is already assigned.");
  }
  await execute(
    `UPDATE orders SET rider_id = :riderId, rider_assigned_at = COALESCE(rider_assigned_at, NOW())
     WHERE id = :id`,
    { id: orderId, riderId },
  );
  return getDeliveryOrderById(orderId);
}

/** Kitchen hands plate to rider — or rider confirms pickup. Moves to out_for_delivery. */
export async function markOrderPickedUp(orderId: number, actor: { riderId?: number; staffId?: number }) {
  await ensureDeliveryColumns();
  const order = await getDeliveryOrderById(orderId);
  if (!order) throw new Error("Order not found.");
  if (order.status !== "confirmed" && order.status !== "out_for_delivery") {
    throw new Error("Order must be confirmed before pickup.");
  }
  if (!order.riderId) throw new Error("Assign a rider before pickup.");
  if (actor.riderId && order.riderId !== actor.riderId) {
    throw new Error("This order is assigned to another rider.");
  }

  const wasAlreadyOut = order.status === "out_for_delivery";
  await execute(
    `UPDATE orders SET
       status = 'out_for_delivery',
       rider_picked_up_at = COALESCE(rider_picked_up_at, NOW())
     WHERE id = :id`,
    { id: orderId },
  );
  const updated = await getDeliveryOrderById(orderId);
  if (!wasAlreadyOut) {
    void emailCustomerStatus(updated).catch((err) =>
      console.error("notify pickup email failed", err),
    );
  }
  return updated;
}

export async function updateRiderLocation(
  orderId: number,
  riderId: number,
  lat: number,
  lng: number,
) {
  await ensureDeliveryColumns();
  const order = await getDeliveryOrderById(orderId);
  if (!order) throw new Error("Order not found.");
  if (order.riderId !== riderId) throw new Error("Not your delivery.");
  if (order.status !== "out_for_delivery") {
    throw new Error("Location updates only while out for delivery.");
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new Error("Invalid coordinates.");
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new Error("Invalid coordinates.");

  await execute(
    `UPDATE orders SET rider_lat = :lat, rider_lng = :lng, rider_location_at = NOW() WHERE id = :id`,
    { id: orderId, lat, lng },
  );
  return getDeliveryOrderById(orderId);
}

export async function riderMarkDelivered(orderId: number, riderId: number) {
  await ensureDeliveryColumns();
  const order = await getDeliveryOrderById(orderId);
  if (!order) throw new Error("Order not found.");
  if (order.riderId !== riderId) throw new Error("Not your delivery.");
  if (order.status !== "out_for_delivery") {
    throw new Error("Order must be out for delivery.");
  }
  // Cash on delivery is collected at the door — record it so reports & payment flags are right.
  await execute(
    `UPDATE orders SET status = 'delivered', delivered_at = NOW(),
       payment_received_at = CASE WHEN payment_method = 'cod' AND payment_received = 0
         THEN NOW() ELSE payment_received_at END,
       payment_received_by = CASE WHEN payment_method = 'cod' AND payment_received = 0
         THEN :riderId ELSE payment_received_by END,
       payment_received = CASE WHEN payment_method = 'cod' THEN 1 ELSE payment_received END
     WHERE id = :id AND status = 'out_for_delivery'`,
    { id: orderId, riderId },
  );
  const updated = await getDeliveryOrderById(orderId);
  void emailCustomerStatus(updated).catch((err) =>
    console.error("notify delivered email failed", err),
  );
  return updated;
}

export async function listRiderBoard(
  riderId: number,
  opts?: { recentPage?: number; recentPageSize?: number; q?: string },
) {
  await ensureDeliveryColumns();
  const settings = await getAppSettings();
  const recentPage = Math.max(1, opts?.recentPage ?? 1);
  const recentPageSize = Math.min(50, Math.max(1, opts?.recentPageSize ?? 25));
  const recentOffset = (recentPage - 1) * recentPageSize;
  const q = (opts?.q ?? "").trim();
  const like = q ? `%${q}%` : "";

  const recentWhere = [
    `o.rider_id = :riderId`,
    `o.status = 'delivered'`,
  ];
  const recentBind: Record<string, string | number> = { riderId };
  if (q) {
    recentWhere.push(`(
      o.order_no LIKE :q
      OR o.customer_name LIKE :q
      OR o.phone LIKE :q
      OR COALESCE(o.address, '') LIKE :q
      OR COALESCE(o.meal_title, '') LIKE :q
    )`);
    recentBind.q = like;
  }

  const [available, active, recent, recentTotalRow, countRows] = await Promise.all([
    queryRows<DeliveryOrderRow>(
      `${ORDER_SELECT}
       WHERE o.status = 'confirmed' AND (o.rider_id IS NULL OR o.rider_id = :riderId)
       ORDER BY o.placed_at ASC
       LIMIT 80`,
      { riderId },
    ),
    queryRows<DeliveryOrderRow>(
      `${ORDER_SELECT}
       WHERE o.rider_id = :riderId AND o.status IN ('confirmed','out_for_delivery')
       ORDER BY
         CASE WHEN o.status = 'out_for_delivery' THEN 0 ELSE 1 END,
         o.placed_at ASC
       LIMIT 40`,
      { riderId },
    ),
    queryRows<DeliveryOrderRow>(
      `${ORDER_SELECT}
       WHERE ${recentWhere.join(" AND ")}
       ORDER BY o.delivered_at DESC
       LIMIT ${recentPageSize} OFFSET ${recentOffset}`,
      recentBind,
    ),
    queryOne<RowDataPacket & { n: number }>(
      `SELECT COUNT(*) AS n FROM orders o WHERE ${recentWhere.join(" AND ")}`,
      recentBind,
    ),
    queryRows<RowDataPacket & { bucket: string; n: number }>(
      `SELECT 'kitchen' AS bucket, COUNT(*) AS n FROM orders
         WHERE status = 'confirmed' AND (rider_id IS NULL OR rider_id = :riderId)
       UNION ALL
       SELECT 'road', COUNT(*) FROM orders
         WHERE rider_id = :riderId AND status = 'out_for_delivery'
       UNION ALL
       SELECT 'mine', COUNT(*) FROM orders
         WHERE rider_id = :riderId AND status = 'confirmed'
       UNION ALL
       SELECT 'done', COUNT(*) FROM orders
         WHERE rider_id = :riderId AND status = 'delivered'`,
      { riderId },
    ),
  ]);

  const counts = { kitchen: 0, road: 0, mine: 0, done: 0 };
  for (const row of countRows) {
    if (row.bucket in counts) {
      counts[row.bucket as keyof typeof counts] = Number(row.n);
    }
  }

  const map = (rows: DeliveryOrderRow[]) =>
    rows.map((r) => mapDeliveryOrder(r, settings.requireCallForCodNew));

  return {
    available: map(available),
    active: map(active),
    recent: map(recent),
    recentTotal: Number(recentTotalRow?.n ?? 0),
    recentPage,
    recentPageSize,
    counts,
  };
}

export async function listCustomerOrders(customerId: number) {
  await ensureDeliveryColumns();
  const settings = await getAppSettings();
  const rows = await queryRows<DeliveryOrderRow>(
    `${ORDER_SELECT}
     WHERE o.customer_id = :customerId
     ORDER BY o.placed_at DESC
     LIMIT 50`,
    { customerId },
  );
  return rows.map((r) => mapDeliveryOrder(r, settings.requireCallForCodNew));
}

export async function getCustomerOrderTracking(customerId: number, orderNo: string) {
  const order = await getDeliveryOrderByNo(orderNo);
  if (!order || order.customerId !== customerId) {
    throw new Error("Order not found.");
  }
  return order;
}

/** Public-ish tracking payload for maps / mobile */
export function toTrackingPayload(order: DeliveryOrderRecord) {
  const isCod = order.payment === "cod";
  return {
    orderNo: order.orderNo,
    status: order.status,
    mealTitle: order.mealTitle,
    quantity: order.quantity,
    address: order.address,
    addressDetail: order.addressDetail,
    locationName: order.locationName,
    destination: {
      lat: order.destinationLat,
      lng: order.destinationLng,
    },
    rider: order.riderId
      ? {
          name: order.riderName,
          lat: order.riderLat,
          lng: order.riderLng,
          locationAt: order.riderLocationAt,
        }
      : null,
    timeline: {
      placedAt: order.placedAt,
      assignedAt: order.riderAssignedAt,
      pickedUpAt: order.riderPickedUpAt,
      deliveredAt: order.deliveredAt,
    },
    total: order.total,
    currencyCode: order.currencyCode,
    payment: order.payment,
    /** COD = collect at door; momo/card = prepaid */
    paymentKind: isCod ? ("cod" as const) : ("prepaid" as const),
    paymentLabel: isCod
      ? "Cash on delivery"
      : order.payment === "card"
        ? "Prepaid (online)"
        : "Prepaid (Mobile Money)",
    /** Amount rider must collect in cash; 0 when prepaid */
    collectAmount: isCod ? order.total : 0,
    paymentReceived: order.paymentReceived,
  };
}

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function issueApiToken(input: {
  subjectType: "staff" | "customer";
  subjectId: number;
  label?: string;
  daysValid?: number;
}) {
  await ensureDeliveryColumns();
  const raw = `tt_${randomBytes(24).toString("hex")}`;
  const tokenHash = hashToken(raw);
  const days = Math.min(30, Math.max(1, input.daysValid ?? 14));
  await execute(
    `INSERT INTO api_tokens (token_hash, subject_type, subject_id, label, expires_at)
     VALUES (:hash, :type, :id, :label, DATE_ADD(NOW(), INTERVAL :days DAY))`,
    {
      hash: tokenHash,
      type: input.subjectType,
      id: input.subjectId,
      label: input.label ?? "mobile",
      days,
    },
  );
  return { token: raw, expiresInDays: days };
}

export async function resolveApiToken(rawToken: string) {
  await ensureDeliveryColumns();
  const tokenHash = hashToken(rawToken.trim());
  const row = await queryOne<
    RowDataPacket & {
      subject_type: "staff" | "customer";
      subject_id: number;
      expires_at: string | null;
    }
  >(
    `SELECT subject_type, subject_id, expires_at FROM api_tokens
     WHERE token_hash = :hash AND (expires_at IS NULL OR expires_at > NOW())
     LIMIT 1`,
    { hash: tokenHash },
  );
  if (!row) return null;
  return { subjectType: row.subject_type, subjectId: row.subject_id };
}

export async function revokeApiTokensForSubject(
  subjectType: "staff" | "customer",
  subjectId: number,
) {
  await ensureDeliveryColumns();
  await execute(
    `DELETE FROM api_tokens WHERE subject_type = :type AND subject_id = :id`,
    { type: subjectType, id: subjectId },
  );
}
