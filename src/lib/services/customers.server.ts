import type { RowDataPacket } from "mysql2";
import { execute, queryRows } from "../db.server";
import type {
  CallOutcome,
  CustomerCallLog,
  CustomerDetail,
  CustomerRecord,
  FeedbackRecord,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
} from "../types";
import { getAppSettings } from "./settings.server";

type CustomerRow = RowDataPacket & {
  id: number;
  name: string | null;
  phone: string;
  email: string | null;
  notes: string | null;
  force_prepaid: number;
  blocked: number;
  blocked_reason: string | null;
  orders_count: number;
  total_spent: string | number;
  last_order_at: string | null;
  first_order_at: string | null;
};

function mapCustomer(r: CustomerRow): CustomerRecord {
  const ordersCount = Number(r.orders_count);
  const isNew = ordersCount <= 1;
  return {
    id: r.id,
    name: r.name,
    phone: r.phone,
    email: r.email,
    notes: r.notes ?? null,
    forcePrepaid: Boolean(r.force_prepaid),
    blocked: Boolean(r.blocked),
    blockedReason: r.blocked_reason,
    ordersCount,
    totalSpent: Number(r.total_spent),
    lastOrderAt: r.last_order_at,
    firstOrderAt: r.first_order_at,
    isNew,
    customerType: isNew ? "first_time" : "repeat",
  };
}

export async function ensureCustomerOpsColumns() {
  const alters = [
    `ALTER TABLE customers ADD COLUMN notes TEXT NULL`,
    `ALTER TABLE customers ADD COLUMN force_prepaid TINYINT(1) NOT NULL DEFAULT 0`,
    `ALTER TABLE customers ADD COLUMN blocked TINYINT(1) NOT NULL DEFAULT 0`,
    `ALTER TABLE customers ADD COLUMN blocked_reason VARCHAR(255) NULL`,
  ];
  for (const sql of alters) {
    try {
      await execute(sql);
    } catch {
      /* already exists */
    }
  }
}

export async function listCustomers(filter?: {
  type?: "all" | "first_time" | "repeat";
  q?: string;
}): Promise<CustomerRecord[]> {
  await ensureCustomerOpsColumns();
  const type = filter?.type ?? "all";
  const q = filter?.q?.trim() ?? "";

  const rows = await queryRows<CustomerRow>(
    `SELECT c.id, c.name, c.phone, c.email, c.notes,
      COALESCE(c.force_prepaid, 0) AS force_prepaid,
      COALESCE(c.blocked, 0) AS blocked,
      c.blocked_reason,
      COUNT(CASE WHEN o.status <> 'cancelled' THEN 1 END) AS orders_count,
      COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN o.total ELSE 0 END), 0) AS total_spent,
      MAX(o.placed_at) AS last_order_at,
      MIN(CASE WHEN o.status <> 'cancelled' THEN o.placed_at END) AS first_order_at
     FROM customers c
     LEFT JOIN orders o ON o.customer_id = c.id
     WHERE (
       :q = '' OR c.name LIKE CONCAT('%', :q, '%') OR c.phone LIKE CONCAT('%', :q, '%')
       OR c.email LIKE CONCAT('%', :q, '%')
     )
     GROUP BY c.id, c.name, c.phone, c.email, c.notes, c.force_prepaid, c.blocked, c.blocked_reason
     HAVING (
       :type = 'all'
       OR (:type = 'first_time' AND orders_count <= 1)
       OR (:type = 'repeat' AND orders_count > 1)
     )
     ORDER BY last_order_at DESC`,
    { type, q },
  );
  return rows.map(mapCustomer);
}

type OrderRow = RowDataPacket & {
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
};

function mapOrder(row: OrderRow, requireCallForCodNew: boolean): OrderRecord {
  const isNewCustomer = Number(row.prior_orders ?? 0) === 0;
  const callConfirmed = Boolean(row.call_confirmed);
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
    needsCallBeforeConfirm:
      requireCallForCodNew && row.payment_method === "cod" && isNewCustomer && !callConfirmed,
    paymentReceived: Boolean(row.payment_received),
    paymentReceivedAt: row.payment_received_at ?? null,
    deliveryLocationId: row.delivery_location_id ?? null,
    addressDetail: row.address_detail ?? null,
    notes: row.notes ?? null,
    placedAt: row.placed_at,
    claimedBy: null,
    claimedByName: null,
    claimedAt: null,
  };
}

type CallRow = RowDataPacket & {
  id: number;
  customer_id: number;
  order_id: number | null;
  staff_name: string | null;
  notes: string;
  outcome: CallOutcome;
  created_at: string;
};

export async function getCustomerDetail(id: number): Promise<CustomerDetail | null> {
  await ensureCustomerOpsColumns();
  const settings = await getAppSettings();
  const rows = await queryRows<CustomerRow>(
    `SELECT c.id, c.name, c.phone, c.email, c.notes,
      COALESCE(c.force_prepaid, 0) AS force_prepaid,
      COALESCE(c.blocked, 0) AS blocked,
      c.blocked_reason,
      COUNT(CASE WHEN o.status <> 'cancelled' THEN 1 END) AS orders_count,
      COALESCE(SUM(CASE WHEN o.status <> 'cancelled' THEN o.total ELSE 0 END), 0) AS total_spent,
      MAX(o.placed_at) AS last_order_at,
      MIN(CASE WHEN o.status <> 'cancelled' THEN o.placed_at END) AS first_order_at
     FROM customers c
     LEFT JOIN orders o ON o.customer_id = c.id
     WHERE c.id = :id
     GROUP BY c.id, c.name, c.phone, c.email, c.notes, c.force_prepaid, c.blocked, c.blocked_reason`,
    { id },
  );
  const base = rows[0] ? mapCustomer(rows[0]) : null;
  if (!base) return null;

  const orderRows = await queryRows<OrderRow>(
    `SELECT o.*,
      (SELECT COUNT(*) FROM orders o2
        WHERE o2.phone = o.phone AND o2.id < o.id AND o2.status <> 'cancelled') AS prior_orders
     FROM orders o
     WHERE o.customer_id = :id
     ORDER BY o.placed_at DESC
     LIMIT 100`,
    { id },
  );
  const orders = orderRows.map((r) => mapOrder(r, settings.requireCallForCodNew));

  let callLogs: CustomerCallLog[] = [];
  try {
    const callRows = await queryRows<CallRow>(
      `SELECT * FROM customer_call_logs WHERE customer_id = :id ORDER BY created_at DESC LIMIT 50`,
      { id },
    );
    callLogs = callRows.map((r) => ({
      id: r.id,
      customerId: r.customer_id,
      orderId: r.order_id,
      staffName: r.staff_name,
      notes: r.notes,
      outcome: r.outcome,
      createdAt: r.created_at,
    }));
  } catch {
    callLogs = [];
  }

  const active = orders.filter((o) => o.status !== "cancelled");
  const cancelled = orders.filter((o) => o.status === "cancelled").length;
  const momo = active.filter((o) => o.payment === "momo").length;
  const cod = active.filter((o) => o.payment === "cod").length;
  const avgOrderValue =
    active.length > 0 ? active.reduce((s, o) => s + o.total, 0) / active.length : 0;
  const preferredPayment: PaymentMethod | null =
    momo === 0 && cod === 0 ? null : momo >= cod ? "momo" : "cod";
  const cancelRate =
    orders.length > 0 ? Math.round((cancelled / orders.length) * 100) : 0;
  let daysSinceLastOrder: number | null = null;
  if (base.lastOrderAt) {
    const last = new Date(base.lastOrderAt).getTime();
    daysSinceLastOrder = Math.max(0, Math.floor((Date.now() - last) / 86400000));
  }

  return {
    ...base,
    orders,
    callLogs,
    paymentBreakdown: { momo, cod },
    patterns: {
      avgOrderValue,
      preferredPayment,
      cancelRate,
      daysSinceLastOrder,
    },
  };
}

export async function updateCustomer(input: {
  id: number;
  name?: string | null;
  email?: string | null;
  notes?: string | null;
}) {
  await ensureCustomerOpsColumns();
  await execute(
    `UPDATE customers SET name = :name, email = :email, notes = :notes WHERE id = :id`,
    {
      id: input.id,
      name: input.name?.trim() || null,
      email: input.email?.trim() || null,
      notes: input.notes?.trim() || null,
    },
  );
  return getCustomerDetail(input.id);
}

export async function setCustomerRestrictions(input: {
  id: number;
  forcePrepaid?: boolean;
  blocked?: boolean;
  blockedReason?: string | null;
}) {
  await ensureCustomerOpsColumns();
  const current = await getCustomerDetail(input.id);
  if (!current) throw new Error("Customer not found.");

  const forcePrepaid =
    input.forcePrepaid !== undefined ? input.forcePrepaid : current.forcePrepaid;
  const blocked = input.blocked !== undefined ? input.blocked : current.blocked;
  const blockedReason = blocked
    ? (input.blockedReason?.trim() || current.blockedReason || "Blocked by manager")
    : null;

  await execute(
    `UPDATE customers SET force_prepaid = :forcePrepaid, blocked = :blocked, blocked_reason = :blockedReason
     WHERE id = :id`,
    {
      id: input.id,
      forcePrepaid: forcePrepaid ? 1 : 0,
      blocked: blocked ? 1 : 0,
      blockedReason,
    },
  );
  if (blocked) {
    const { revokeApiTokensForSubject } = await import("./delivery.server");
    await revokeApiTokensForSubject("customer", input.id).catch(() => undefined);
  }
  return getCustomerDetail(input.id);
}

type FeedbackRow = RowDataPacket & {
  id: number;
  meal_id: number | null;
  meal_title: string;
  rating: number;
  comment: string;
  customer_name: string;
  created_at: string;
};

export async function listFeedback(): Promise<FeedbackRecord[]> {
  const rows = await queryRows<FeedbackRow>(
    `SELECT * FROM feedback ORDER BY created_at DESC LIMIT 100`,
  );
  return rows.map((r) => ({
    id: r.id,
    mealId: r.meal_id,
    mealTitle: r.meal_title,
    rating: r.rating,
    comment: r.comment,
    customerName: r.customer_name,
    createdAt: r.created_at,
  }));
}

export async function createFeedback(input: {
  mealId?: number | null;
  mealTitle: string;
  rating: number;
  comment: string;
  customerName?: string;
}) {
  if (input.rating < 1 || input.rating > 5) throw new Error("Rating must be 1–5.");
  await execute(
    `INSERT INTO feedback (meal_id, meal_title, rating, comment, customer_name)
     VALUES (:mealId, :mealTitle, :rating, :comment, :customerName)`,
    {
      mealId: input.mealId ?? null,
      mealTitle: input.mealTitle,
      rating: input.rating,
      comment: input.comment.trim(),
      customerName: (input.customerName?.trim() || "Guest").slice(0, 120),
    },
  );
}
