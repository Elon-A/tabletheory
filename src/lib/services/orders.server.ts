import { randomInt } from "node:crypto";
import type { RowDataPacket } from "mysql2";
import { getCustomerAuthUser } from "../customer-auth.server";
import { todayInTimezone, isTodayOrderCutoffPassed, formatCutoffLabel } from "../datetime";
import { execute, queryOne, queryRows } from "../db.server";
import { getAppSettings } from "./settings.server";
import { getMealById } from "./meals.server";
import { claimPromoUse, releasePromoUse, validatePromoForCheckout } from "./promos.server";
import {
  ensureOrderEmailColumn,
  notifyNewOrder,
  notifyOrderStatusChange,
  notifyPaymentReceived,
} from "./notifications.server";
import { getDeliveryLocation } from "./locations.server";
import { createFlutterwaveCheckout, verifyFlutterwaveTransaction } from "./flutterwave.server";
import { createPesapalCheckout, getPesapalTransactionStatus } from "./pesapal.server";
import {
  attachOrderIdentityToCustomer,
  saveCustomerDeliveryPrefs,
} from "./customer-account.server";
import type {
  CallOutcome,
  CateringEnquiryRecord,
  CateringStatus,
  OrderRecord,
  OrderStaffNote,
  OrderStaffNoteKind,
  OrderStatus,
  PaymentMethod,
} from "../types";
import { allowedNextStatuses } from "../types";
import { getDeliveryOrderById } from "./delivery.server";
import { orderTrackingUrl } from "./tracking.server";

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
  stripe_session_id?: string | null;
  notes?: string | null;
  claimed_by?: number | null;
  claimed_at?: string | Date | null;
  claimed_by_name?: string | null;
};

type CustomerFlags = RowDataPacket & {
  id: number;
  blocked: number;
  force_prepaid: number;
  blocked_reason: string | null;
};

function mapOrder(row: OrderRow, requireCallForCodNew: boolean): OrderRecord {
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

function normalizePhone(phone: string) {
  return phone.replace(/\s+/g, "").trim();
}

async function findOrCreateCustomer(name: string, phone: string, email?: string | null) {
  const normalized = normalizePhone(phone);
  const emailVal = email?.trim() || null;
  const existing = await queryOne<CustomerFlags>(
    `SELECT id, blocked, force_prepaid, blocked_reason FROM customers WHERE phone = :phone`,
    { phone: normalized },
  );
  if (existing) {
    // Never overwrite name/email from guest checkout — that was an account-takeover vector
    return existing;
  }
  const result = await execute(
    `INSERT INTO customers (name, phone, email) VALUES (:name, :phone, :email)`,
    { name, phone: normalized, email: emailVal },
  );
  return {
    id: result.insertId,
    blocked: 0,
    force_prepaid: 0,
    blocked_reason: null,
  } as CustomerFlags;
}

/** Short codes: TT-A3K9P — crypto-random, easy to type for MoMo. */
const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function randomCode(length: number) {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]!;
  }
  return out;
}

async function makeUniqueOrderNo() {
  for (let attempt = 0; attempt < 12; attempt++) {
    const orderNo = `TT-${randomCode(5)}`;
    const exists = await queryOne<RowDataPacket>(
      `SELECT id FROM orders WHERE order_no = :orderNo LIMIT 1`,
      { orderNo },
    );
    if (!exists) return orderNo;
  }
  throw new Error("Could not allocate an order reference. Please try again.");
}

async function makeUniqueEnquiryNo() {
  for (let attempt = 0; attempt < 12; attempt++) {
    const enquiryNo = `TC-${randomCode(5)}`;
    const exists = await queryOne<RowDataPacket>(
      `SELECT id FROM catering_enquiries WHERE enquiry_no = :enquiryNo LIMIT 1`,
      { enquiryNo },
    );
    if (!exists) return enquiryNo;
  }
  throw new Error("Could not allocate an enquiry reference. Please try again.");
}

export async function listOrders(status?: OrderStatus | "all"): Promise<OrderRecord[]> {
  const settings = await getAppSettings();
  const rows = await queryRows<OrderRow>(
    `SELECT o.*,
      (SELECT COUNT(*) FROM orders o2
        WHERE o2.phone = o.phone AND o2.id < o.id AND o2.status <> 'cancelled') AS prior_orders
     FROM orders o
     WHERE (:status = 'all' OR o.status = :status)
     ORDER BY o.placed_at DESC
     LIMIT 200`,
    { status: status ?? "all" },
  );
  return rows.map((r) => mapOrder(r, settings.requireCallForCodNew));
}

export async function updateOrderStatus(
  id: number,
  status: OrderStatus,
  opts?: { allowCallOverride?: boolean; isManager?: boolean },
) {
  const settings = await getAppSettings();
  const current = await queryOne<OrderRow>(
    `SELECT o.*,
      (SELECT COUNT(*) FROM orders o2
        WHERE o2.phone = o.phone AND o2.id < o.id AND o2.status <> 'cancelled') AS prior_orders
     FROM orders o WHERE o.id = :id`,
    { id },
  );
  if (!current) throw new Error("Order not found.");

  const mapped = mapOrder(current, settings.requireCallForCodNew);

  if (status === current.status) {
    return mapped;
  }

  const allowed = allowedNextStatuses(current.status, { isManager: opts?.isManager });
  if (!allowed.includes(status)) {
    if (current.status === "delivered") {
      throw new Error("Delivered orders are final and cannot be changed.");
    }
    if (current.status === "cancelled" && !opts?.isManager) {
      throw new Error("Cancelled orders can only be reopened by a manager or admin.");
    }
    throw new Error(
      `Cannot move from “${current.status.replace(/_/g, " ")}” to “${status.replace(/_/g, " ")}”. Status only moves forward.`,
    );
  }

  if (
    status === "confirmed" &&
    mapped.needsCallBeforeConfirm &&
    !opts?.allowCallOverride
  ) {
    throw new Error(
      "First-time COD orders require a call confirmation note before confirming. Log the call first, or ask a manager to override.",
    );
  }

  if (
    status === "confirmed" &&
    (mapped.payment === "momo" || mapped.payment === "card") &&
    !mapped.paymentReceived &&
    !opts?.allowCallOverride
  ) {
    throw new Error(
      "Mark this prepayment as received before confirming the order (or ask a manager to override).",
    );
  }

  // Guard on the current status so two staff clicking at once can't double-transition.
  const extra =
    status === "delivered"
      ? `, delivered_at = COALESCE(delivered_at, NOW()),
         payment_received_at = CASE WHEN payment_method = 'cod' AND payment_received = 0
           THEN NOW() ELSE payment_received_at END,
         payment_received = CASE WHEN payment_method = 'cod' THEN 1 ELSE payment_received END`
      : "";
  const res = await execute(
    `UPDATE orders SET status = :status${extra} WHERE id = :id AND status = :fromStatus`,
    { id, status, fromStatus: current.status },
  );
  if (Number(res.affectedRows ?? 0) === 0) {
    throw new Error("This order was just updated by someone else. Refresh and try again.");
  }
  const row = await queryOne<OrderRow>(
    `SELECT o.*,
      (SELECT COUNT(*) FROM orders o2
        WHERE o2.phone = o.phone AND o2.id < o.id AND o2.status <> 'cancelled') AS prior_orders
     FROM orders o WHERE o.id = :id`,
    { id },
  );
  const updated = row ? mapOrder(row, settings.requireCallForCodNew) : null;

  if (updated && status !== "pending") {
    // email omitted → checkout email on the order, then the customer account email
    void notifyOrderStatusChange({
      orderNo: updated.orderNo,
      customerName: updated.customerName,
      mealTitle: updated.mealTitle,
      status: updated.status,
      total: updated.total,
    }).catch((err) => console.error("notifyOrderStatusChange failed", err));
  }

  return updated;
}

export async function logOrderCall(input: {
  orderId: number;
  staffId: number;
  staffName: string;
  notes: string;
  outcome?: CallOutcome;
}) {
  await ensureOrderNotesTable();
  const notes = input.notes.trim();
  if (notes.length < 3) throw new Error("Please add call notes (what was discussed).");

  const order = await queryOne<OrderRow>(`SELECT * FROM orders WHERE id = :id`, {
    id: input.orderId,
  });
  if (!order) throw new Error("Order not found.");

  const stamp = new Date().toISOString().replace("T", " ").slice(0, 19);
  const entry = `[${stamp}] ${input.staffName}: ${notes}`;
  const previous = (order.call_notes ?? "").trim();
  const merged = previous ? `${previous}\n\n${entry}` : entry;

  await execute(
    `UPDATE orders SET call_confirmed = 1, call_confirmed_at = NOW(),
      call_confirmed_by = :staffId, call_notes = :notes
     WHERE id = :id`,
    { id: input.orderId, staffId: input.staffId, notes: merged },
  );

  await insertOrderStaffNote({
    orderId: input.orderId,
    staffId: input.staffId,
    staffName: input.staffName,
    body: notes,
    kind: "call",
  });

  if (order.customer_id) {
    await execute(
      `INSERT INTO customer_call_logs (customer_id, order_id, staff_id, staff_name, notes, outcome)
       VALUES (:customerId, :orderId, :staffId, :staffName, :notes, :outcome)`,
      {
        customerId: order.customer_id,
        orderId: input.orderId,
        staffId: input.staffId,
        staffName: input.staffName,
        notes,
        outcome: input.outcome ?? "confirmed",
      },
    );
  }

  return getDeliveryOrderById(input.orderId);
}

let orderNotesReady = false;

async function ensureOrderNotesTable() {
  if (orderNotesReady) return;
  try {
    await execute(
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
    );
  } catch {
    /* already exists */
  }
  for (const sql of [
    `ALTER TABLE orders ADD COLUMN claimed_by INT UNSIGNED NULL`,
    `ALTER TABLE orders ADD COLUMN claimed_at DATETIME NULL`,
  ]) {
    try {
      await execute(sql);
    } catch {
      /* already applied */
    }
  }
  orderNotesReady = true;
}

async function insertOrderStaffNote(input: {
  orderId: number;
  staffId: number;
  staffName: string;
  body: string;
  kind: OrderStaffNoteKind;
}) {
  await ensureOrderNotesTable();
  await execute(
    `INSERT INTO order_staff_notes (order_id, staff_id, staff_name, body, kind)
     VALUES (:orderId, :staffId, :staffName, :body, :kind)`,
    {
      orderId: input.orderId,
      staffId: input.staffId,
      staffName: input.staffName,
      body: input.body.trim(),
      kind: input.kind,
    },
  );
}

function mapOrderStaffNote(
  row: RowDataPacket & {
    id: number;
    order_id: number;
    staff_id: number | null;
    staff_name: string;
    body: string;
    kind: OrderStaffNoteKind;
    created_at: string | Date;
  },
): OrderStaffNote {
  return {
    id: row.id,
    orderId: row.order_id,
    staffId: row.staff_id,
    staffName: row.staff_name,
    body: row.body,
    kind: row.kind,
    createdAt:
      typeof row.created_at === "string"
        ? row.created_at
        : new Date(row.created_at).toISOString(),
  };
}

export async function listOrderStaffNotes(orderId: number): Promise<OrderStaffNote[]> {
  await ensureOrderNotesTable();
  const rows = await queryRows<
    RowDataPacket & {
      id: number;
      order_id: number;
      staff_id: number | null;
      staff_name: string;
      body: string;
      kind: OrderStaffNoteKind;
      created_at: string | Date;
    }
  >(
    `SELECT * FROM order_staff_notes WHERE order_id = :orderId ORDER BY created_at ASC, id ASC`,
    { orderId },
  );

  // Backfill legacy single call_notes into timeline if no call entries exist yet
  if (rows.length === 0) {
    const order = await queryOne<OrderRow>(`SELECT call_notes FROM orders WHERE id = :id`, {
      id: orderId,
    });
    if (order?.call_notes?.trim()) {
      return [
        {
          id: 0,
          orderId,
          staffId: null,
          staffName: "Staff",
          body: order.call_notes.trim(),
          kind: "call",
          createdAt: new Date().toISOString(),
        },
      ];
    }
  }

  return rows.map(mapOrderStaffNote);
}

export async function addOrderStaffNote(input: {
  orderId: number;
  staffId: number;
  staffName: string;
  body: string;
}) {
  const body = input.body.trim();
  if (body.length < 2) throw new Error("Write a short note before saving.");
  const order = await queryOne<OrderRow>(`SELECT id FROM orders WHERE id = :id`, {
    id: input.orderId,
  });
  if (!order) throw new Error("Order not found.");

  await insertOrderStaffNote({
    orderId: input.orderId,
    staffId: input.staffId,
    staffName: input.staffName,
    body,
    kind: "note",
  });

  return listOrderStaffNotes(input.orderId);
}

export async function claimOrderForStaff(input: {
  orderId: number;
  staffId: number;
  staffName: string;
  force?: boolean;
}) {
  await ensureOrderNotesTable();
  const order = await queryOne<OrderRow & { claimed_by?: number | null }>(
    `SELECT id, status, claimed_by FROM orders WHERE id = :id`,
    { id: input.orderId },
  );
  if (!order) throw new Error("Order not found.");
  if (order.status === "delivered" || order.status === "cancelled") {
    throw new Error("Finished orders cannot be claimed.");
  }
  if (order.claimed_by && order.claimed_by !== input.staffId && !input.force) {
    throw new Error("Another staff member already claimed this order.");
  }

  await execute(
    `UPDATE orders SET claimed_by = :staffId, claimed_at = NOW() WHERE id = :id`,
    { id: input.orderId, staffId: input.staffId },
  );

  if (!order.claimed_by || order.claimed_by !== input.staffId) {
    await insertOrderStaffNote({
      orderId: input.orderId,
      staffId: input.staffId,
      staffName: input.staffName,
      body: `${input.staffName} claimed this order.`,
      kind: "claim",
    });
  }

  return getDeliveryOrderById(input.orderId);
}

export async function releaseOrderClaim(input: {
  orderId: number;
  staffId: number;
  staffName: string;
  force?: boolean;
}) {
  await ensureOrderNotesTable();
  const order = await queryOne<OrderRow & { claimed_by?: number | null }>(
    `SELECT id, claimed_by FROM orders WHERE id = :id`,
    { id: input.orderId },
  );
  if (!order) throw new Error("Order not found.");
  if (!order.claimed_by) return getDeliveryOrderById(input.orderId);
  if (order.claimed_by !== input.staffId && !input.force) {
    throw new Error("Only the claimed staff member can release this order.");
  }

  await execute(`UPDATE orders SET claimed_by = NULL, claimed_at = NULL WHERE id = :id`, {
    id: input.orderId,
  });

  await insertOrderStaffNote({
    orderId: input.orderId,
    staffId: input.staffId,
    staffName: input.staffName,
    body: `${input.staffName} released this order back to the pool.`,
    kind: "release",
  });

  return getDeliveryOrderById(input.orderId);
}

export async function placeDailyOrder(input: {
  mealId: number;
  quantity: number;
  payment: PaymentMethod;
  locationId: number;
  addressDetail: string;
  phone: string;
  email?: string;
  customerName?: string;
  promoCode?: string;
  notes?: string;
  /** Absolute origin for Flutterwave redirect URL, e.g. https://example.com */
  checkoutOrigin?: string;
  /** Server-generated orders (weekly meal plans): no browser session involved. */
  planContext?: { customerId: number; mealPlanId: number };
}) {
  const settings = await getAppSettings();
  if (!settings.acceptingOrders) {
    throw new Error("We are not accepting new orders right now.");
  }

  const meal = await getMealById(input.mealId);
  if (!meal || !meal.available) throw new Error("That meal is not available.");
  const serviceDay = meal.serviceDate.slice(0, 10);
  const todayStr = todayInTimezone(settings.timezone);
  if (serviceDay < todayStr) {
    throw new Error("That meal day has already passed. Please choose an upcoming plate.");
  }
  if (isTodayOrderCutoffPassed(serviceDay, settings.orderCutoffTime, settings.timezone)) {
    throw new Error(
      `Today's plate is closed. Orders cut off at ${formatCutoffLabel(settings.orderCutoffTime)}. Choose another day.`,
    );
  }

  const location = await getDeliveryLocation(input.locationId);
  if (!location || !location.active) {
    throw new Error("Please choose a valid delivery location.");
  }
  const detail = input.addressDetail.trim();
  if (detail.length < 3) {
    throw new Error("Please add a few more delivery details (plot, landmark, etc.).");
  }
  const address = `${location.name}: ${detail}`.slice(0, 255);

  const sessionCustomer = input.planContext
    ? { customerId: input.planContext.customerId, name: input.customerName ?? "" }
    : await getCustomerAuthUser();

  const customerName = (
    input.customerName?.trim() ||
    sessionCustomer?.name ||
    "Guest"
  ).slice(0, 120);

  let customer: CustomerFlags;
  if (sessionCustomer) {
    const attached = await attachOrderIdentityToCustomer(sessionCustomer.customerId, {
      name: customerName,
      phone: input.phone,
      email: input.email,
    });
    if (!attached) throw new Error("Could not update your account for this order.");
    customer = attached as CustomerFlags;
  } else {
    customer = await findOrCreateCustomer(customerName, input.phone, input.email);
  }

  if (customer.blocked) {
    throw new Error(
      customer.blocked_reason?.trim() ||
        "This customer is blocked from placing orders. Please call the kitchen.",
    );
  }

  let payment = input.payment;
  if (customer.force_prepaid && payment === "cod") {
    throw new Error(
      "This customer is locked to prepayment only. Please choose Mobile Money or pay online.",
    );
  }

  if (payment === "card" && !settings.onlinePaymentsReady) {
    throw new Error("Online card / MoMo payments are not available right now.");
  }

  const codMax = Math.max(1, settings.codMaxQuantity);
  let quantity = Math.max(1, Math.floor(input.quantity));
  if (meal.platesLeft != null && quantity > meal.platesLeft) {
    throw new Error(
      meal.platesLeft === 0
        ? "Sorry — this plate is sold out."
        : `Only ${meal.platesLeft} plate${meal.platesLeft === 1 ? "" : "s"} left for this day.`,
    );
  }
  if (payment === "cod" && quantity > codMax) {
    throw new Error(
      `Cash on delivery is limited to ${codMax} plate${codMax === 1 ? "" : "s"}. Choose prepayment for larger orders.`,
    );
  }

  const unitPrice = meal.price;
  const subtotal = unitPrice * quantity;
  const deliveryFee = Math.max(0, Number(location.deliveryFee) || 0);
  let discountAmount = 0;
  let promoCode: string | null = null;

  if (input.promoCode?.trim()) {
    const validated = await validatePromoForCheckout(input.promoCode, subtotal);
    if (!validated.ok) throw new Error(validated.error);
    discountAmount = validated.discountAmount;
    promoCode = validated.promo.code;
  }

  const total = Math.max(0, subtotal - discountAmount + deliveryFee);
  const phone = normalizePhone(input.phone);
  const orderNo = await makeUniqueOrderNo();
  const customerEmail = input.email?.trim() || null;
  await ensureOrderEmailColumn();

  if (promoCode && !(await claimPromoUse(promoCode))) {
    throw new Error("This promo has just reached its usage limit.");
  }

  const result = await execute(
    `INSERT INTO orders
      (order_no, customer_id, customer_name, phone, address, delivery_location_id, address_detail,
       meal_id, meal_title, service_date, quantity, unit_price, subtotal, discount_amount, delivery_fee, total,
       currency_code, promo_code, payment_method, notes, customer_email, meal_plan_id, status)
     VALUES
      (:orderNo, :customerId, :customerName, :phone, :address, :locationId, :addressDetail,
       :mealId, :mealTitle, :serviceDate, :quantity, :unitPrice, :subtotal, :discountAmount, :deliveryFee, :total,
       :currencyCode, :promoCode, :payment, :notes, :customerEmail, :mealPlanId, 'pending')`,
    {
      orderNo,
      customerId: customer.id,
      customerName,
      phone,
      address,
      locationId: location.id,
      addressDetail: detail,
      mealId: meal.id,
      mealTitle: meal.title,
      serviceDate: meal.serviceDate,
      quantity,
      unitPrice,
      subtotal,
      discountAmount,
      deliveryFee,
      total,
      currencyCode: settings.currencyCode,
      promoCode,
      payment,
      notes: input.notes?.trim() || null,
      customerEmail,
      mealPlanId: input.planContext?.mealPlanId ?? null,
    },
  ).catch(async (err) => {
    if (promoCode) await releasePromoUse(promoCode).catch(() => undefined);
    throw err;
  });

  // Plate cap: re-count after inserting so two simultaneous checkouts can't oversell.
  if (meal.maxPlates != null) {
    const sold = await queryOne<RowDataPacket & { n: string | number }>(
      `SELECT COALESCE(SUM(quantity), 0) AS n FROM orders
       WHERE meal_id = :mealId AND status <> 'cancelled'`,
      { mealId: meal.id },
    );
    if (Number(sold?.n ?? 0) > meal.maxPlates) {
      await execute(`DELETE FROM orders WHERE id = :id`, { id: result.insertId });
      if (promoCode) await releasePromoUse(promoCode).catch(() => undefined);
      throw new Error("Sorry — the last plates were just taken. Please choose another day.");
    }
  }

  await saveCustomerDeliveryPrefs(customer.id, location.id, detail).catch((err) =>
    console.error("saveCustomerDeliveryPrefs failed", err),
  );

  let checkoutUrl: string | null = null;
  if (payment === "card") {
   try {
    const { assertAllowedCheckoutOrigin } = await import("../security.server");
    const origin = assertAllowedCheckoutOrigin(input.checkoutOrigin || "");
    const provider = settings.onlinePaymentProvider;

    if (provider === "pesapal") {
      const session = await createPesapalCheckout({
        orderNo,
        orderId: result.insertId,
        total,
        currencyCode: settings.currencyCode,
        mealTitle: meal.title,
        quantity,
        customerName,
        customerEmail: input.email,
        customerPhone: phone,
        callbackUrl: `${origin}/?paid=${encodeURIComponent(orderNo)}&provider=pesapal`,
        cancellationUrl: `${origin}/?cancelled=${encodeURIComponent(orderNo)}&provider=pesapal`,
      });
      await execute(`UPDATE orders SET stripe_session_id = :sid WHERE id = :id`, {
        sid: session.trackingId,
        id: result.insertId,
      });
      checkoutUrl = session.url;
    } else {
      const session = await createFlutterwaveCheckout({
        orderNo,
        orderId: result.insertId,
        total,
        currencyCode: settings.currencyCode,
        mealTitle: meal.title,
        quantity,
        customerName,
        customerEmail: input.email,
        customerPhone: phone,
        redirectUrl: `${origin}/?paid=${encodeURIComponent(orderNo)}`,
      });
      await execute(`UPDATE orders SET stripe_session_id = :sid WHERE id = :id`, {
        sid: session.txRef,
        id: result.insertId,
      });
      checkoutUrl = session.url;
    }
   } catch (err) {
    // No payment link → don't leave a ghost "pending" order in the kitchen queue.
    await execute(
      `UPDATE orders SET status = 'cancelled',
         notes = CONCAT(COALESCE(notes, ''), :why)
       WHERE id = :id AND payment_received = 0`,
      { id: result.insertId, why: "\n[system] Online checkout could not be started." },
    ).catch(() => undefined);
    if (promoCode) await releasePromoUse(promoCode).catch(() => undefined);
    console.error("[placeDailyOrder] online checkout failed", err);
    throw new Error(
      `We couldn't start the online payment (${err instanceof Error ? err.message : "unknown error"}). Your order was not placed — please try again or choose another payment method.`,
    );
   }
  }

  void notifyNewOrder({
    orderNo,
    customerName,
    phone,
    email: input.email,
    address,
    mealTitle: meal.title,
    payment,
    total,
  }).catch((err) => console.error("notifyNewOrder failed", err));

  return {
    id: result.insertId,
    orderNo,
    total,
    discountAmount,
    subtotal,
    currencyCode: settings.currencyCode,
    currencySymbol: settings.currencySymbol,
    currencyDecimals: settings.currencyDecimals,
    merchantCode: settings.merchantCode,
    payment,
    meal,
    checkoutUrl,
    trackUrl: orderTrackingUrl(orderNo),
  };
}

export async function markOrderPaymentReceived(input: {
  orderId: number;
  staffId: number;
}) {
  const row = await queryOne<OrderRow>(`SELECT * FROM orders WHERE id = :id`, {
    id: input.orderId,
  });
  if (!row) throw new Error("Order not found.");
  if (row.payment_method === "cod") {
    throw new Error("COD orders are marked paid on delivery — use order status instead.");
  }
  const paidRes = await execute(
    `UPDATE orders SET
       payment_received = 1,
       payment_received_at = NOW(),
       payment_received_by = :staffId
     WHERE id = :id AND payment_received = 0`,
    { id: input.orderId, staffId: input.staffId },
  );
  if (Number(paidRes.affectedRows ?? 0) > 0) {
    void notifyPaymentReceived({
      orderNo: row.order_no,
      customerName: row.customer_name,
      total: Number(row.total),
    });
  }
  const settings = await getAppSettings();
  const updated = await queryOne<OrderRow>(
    `SELECT o.*,
      (SELECT COUNT(*) FROM orders o2
        WHERE o2.phone = o.phone AND o2.id < o.id AND o2.status <> 'cancelled') AS prior_orders
     FROM orders o WHERE o.id = :id`,
    { id: input.orderId },
  );
  return updated ? mapOrder(updated, settings.requireCallForCodNew) : null;
}

export async function confirmFlutterwaveCheckout(input: {
  transactionId: string;
  txRef?: string;
}) {
  const verified = await verifyFlutterwaveTransaction(input.transactionId);
  const status = (verified.status || "").toLowerCase();
  if (status !== "successful" && status !== "success") {
    throw new Error("Payment is not complete yet.");
  }

  const orderNo = String(verified.tx_ref ?? "").trim();
  if (!orderNo) throw new Error("Could not match this Flutterwave payment to an order.");
  if (input.txRef && input.txRef.trim() && input.txRef.trim() !== orderNo) {
    throw new Error("Payment reference does not match this order.");
  }

  const row = await queryOne<OrderRow>(`SELECT * FROM orders WHERE order_no = :orderNo`, {
    orderNo,
  });
  if (!row) throw new Error("Order not found for this payment.");

  if (row.payment_method !== "card") {
    throw new Error("This order is not an online payment.");
  }
  if (row.payment_received) {
    return { orderNo: row.order_no, paid: true };
  }

  const paidAmount = Number(verified.amount);
  const expected = Number(row.total);
  if (!Number.isFinite(paidAmount) || Math.abs(paidAmount - expected) > 0.01) {
    throw new Error("Paid amount does not match the order total.");
  }

  const paidCurrency = String(verified.currency ?? "")
    .trim()
    .toUpperCase();
  if (!paidCurrency || paidCurrency !== String(row.currency_code).toUpperCase()) {
    throw new Error("Paid currency does not match the order.");
  }

  if (row.stripe_session_id && row.stripe_session_id !== orderNo) {
    throw new Error("Payment reference does not match this order.");
  }

  const paidRes = await execute(
    `UPDATE orders SET
       payment_received = 1,
       payment_received_at = NOW(),
       stripe_session_id = COALESCE(stripe_session_id, :sid)
     WHERE id = :id AND payment_received = 0`,
    { id: row.id, sid: String(verified.id ?? input.transactionId) },
  );
  // Only the request that actually flipped the flag emails (IPN + browser return can race).
  if (Number(paidRes.affectedRows ?? 0) > 0) {
    void notifyPaymentReceived({
      orderNo: row.order_no,
      customerName: row.customer_name,
      total: Number(row.total),
    });
  }

  return { orderNo: row.order_no, paid: true };
}

export async function confirmPesapalCheckout(input: {
  orderTrackingId: string;
  merchantReference?: string;
}) {
  const verified = await getPesapalTransactionStatus(input.orderTrackingId);
  const status = (verified.payment_status_description || "").toUpperCase();
  const completed = status === "COMPLETED" || verified.status_code === 1;
  if (!completed) {
    throw new Error(
      status === "FAILED" || verified.status_code === 2
        ? "Payment failed."
        : "Payment is not complete yet.",
    );
  }

  const orderNo = String(verified.merchant_reference ?? "").trim();
  if (!orderNo) throw new Error("Could not match this Pesapal payment to an order.");
  if (
    input.merchantReference &&
    input.merchantReference.trim() &&
    input.merchantReference.trim() !== orderNo
  ) {
    throw new Error("Payment reference does not match this order.");
  }

  const row = await queryOne<OrderRow>(`SELECT * FROM orders WHERE order_no = :orderNo`, {
    orderNo,
  });
  if (!row) throw new Error("Order not found for this payment.");

  if (row.payment_method !== "card") {
    throw new Error("This order is not an online payment.");
  }
  if (row.payment_received) {
    return { orderNo: row.order_no, paid: true, orderTrackingId: input.orderTrackingId };
  }

  const paidAmount = Number(verified.amount);
  const expected = Number(row.total);
  if (!Number.isFinite(paidAmount) || Math.abs(paidAmount - expected) > 0.01) {
    throw new Error("Paid amount does not match the order total.");
  }

  const paidCurrency = String(verified.currency ?? "")
    .trim()
    .toUpperCase();
  if (!paidCurrency || paidCurrency !== String(row.currency_code).toUpperCase()) {
    throw new Error("Paid currency does not match the order.");
  }

  if (row.stripe_session_id && row.stripe_session_id !== input.orderTrackingId) {
    throw new Error("Payment reference does not match this order.");
  }

  const paidRes = await execute(
    `UPDATE orders SET
       payment_received = 1,
       payment_received_at = NOW(),
       stripe_session_id = COALESCE(stripe_session_id, :sid)
     WHERE id = :id AND payment_received = 0`,
    { id: row.id, sid: input.orderTrackingId },
  );
  // Only the request that actually flipped the flag emails (IPN + browser return can race).
  if (Number(paidRes.affectedRows ?? 0) > 0) {
    void notifyPaymentReceived({
      orderNo: row.order_no,
      customerName: row.customer_name,
      total: Number(row.total),
    });
  }

  return { orderNo: row.order_no, paid: true, orderTrackingId: input.orderTrackingId };
}

export async function placeCateringEnquiry(input: {
  contactName: string;
  organisation?: string;
  phone: string;
  email?: string;
  eventDate: string;
  eventLocation?: string;
  guests: number;
  notes?: string;
}) {
  await ensureCateringColumns();
  const enquiryNo = await makeUniqueEnquiryNo();
  await execute(
    `INSERT INTO catering_enquiries
      (enquiry_no, contact_name, organisation, phone, email, event_date, event_location, guests, notes)
     VALUES (:enquiryNo, :contactName, :organisation, :phone, :email, :eventDate, :eventLocation, :guests, :notes)`,
    {
      enquiryNo,
      contactName: input.contactName.trim(),
      organisation: input.organisation?.trim() || null,
      phone: normalizePhone(input.phone),
      email: input.email?.trim() || null,
      eventDate: input.eventDate,
      eventLocation: input.eventLocation?.trim() || null,
      guests: input.guests,
      notes: input.notes?.trim() || null,
    },
  );
  return { enquiryNo };
}

type CateringRow = RowDataPacket & {
  id: number;
  enquiry_no: string;
  contact_name: string;
  organisation: string | null;
  phone: string;
  email: string | null;
  event_date: string | Date;
  event_location?: string | null;
  guests: number;
  notes: string | null;
  staff_notes?: string | null;
  status: CateringStatus;
  reminder_at?: string | Date | null;
  contacted_at?: string | Date | null;
  created_at: Date | string;
};

function toIsoDate(value: string | Date) {
  if (typeof value === "string") return value.slice(0, 10);
  return value.toISOString().slice(0, 10);
}

function toIsoDateTime(value: string | Date | null | undefined) {
  if (value == null) return null;
  if (typeof value === "string") {
    return value.includes("T") ? value : value.replace(" ", "T");
  }
  return value.toISOString();
}

function mapCatering(row: CateringRow): CateringEnquiryRecord {
  return {
    id: row.id,
    enquiryNo: row.enquiry_no,
    contactName: row.contact_name,
    organisation: row.organisation,
    phone: row.phone,
    email: row.email,
    eventDate: toIsoDate(row.event_date),
    eventLocation: row.event_location ?? null,
    guests: row.guests,
    notes: row.notes,
    staffNotes: row.staff_notes ?? null,
    status: row.status,
    reminderAt: toIsoDateTime(row.reminder_at),
    contactedAt: toIsoDateTime(row.contacted_at),
    createdAt:
      typeof row.created_at === "string"
        ? row.created_at
        : new Date(row.created_at).toISOString(),
  };
}

let cateringColumnsReady = false;

export async function ensureCateringColumns() {
  if (cateringColumnsReady) return;
  const alters = [
    `ALTER TABLE catering_enquiries
      MODIFY status ENUM('new','contacted','quoted','won','lost','closed') NOT NULL DEFAULT 'new'`,
    `ALTER TABLE catering_enquiries ADD COLUMN event_location VARCHAR(255) NULL`,
    `ALTER TABLE catering_enquiries ADD COLUMN staff_notes TEXT NULL`,
    `ALTER TABLE catering_enquiries ADD COLUMN reminder_at DATETIME NULL`,
    `ALTER TABLE catering_enquiries ADD COLUMN contacted_at DATETIME NULL`,
  ];
  for (const sql of alters) {
    try {
      await execute(sql);
    } catch {
      /* already applied */
    }
  }
  cateringColumnsReady = true;
}

export type CateringListParams = {
  status?: CateringStatus | "all" | "open" | "reminders";
  q?: string;
  page?: number;
  pageSize?: number;
};

export type CateringListResult = {
  enquiries: CateringEnquiryRecord[];
  total: number;
  page: number;
  pageSize: number;
  counts: {
    all: number;
    open: number;
    reminders: number;
    new: number;
    contacted: number;
    quoted: number;
    won: number;
    lost: number;
    closed: number;
  };
};

function cateringListWhere(params: CateringListParams) {
  const status = params.status ?? "all";
  const q = (params.q ?? "").trim();
  const like = q ? `%${q}%` : "";
  const clauses: string[] = ["1=1"];
  const bind: Record<string, string | number> = {};

  if (status === "open") {
    clauses.push(`status IN ('new','contacted','quoted')`);
  } else if (status === "reminders") {
    clauses.push(`reminder_at IS NOT NULL`);
    clauses.push(`reminder_at <= DATE_ADD(NOW(), INTERVAL 1 DAY)`);
    clauses.push(`status IN ('new','contacted','quoted')`);
  } else if (status !== "all") {
    clauses.push(`status = :status`);
    bind.status = status;
  }

  if (q) {
    clauses.push(`(
      enquiry_no LIKE :q
      OR contact_name LIKE :q
      OR COALESCE(organisation, '') LIKE :q
      OR phone LIKE :q
      OR COALESCE(email, '') LIKE :q
      OR COALESCE(event_location, '') LIKE :q
      OR COALESCE(notes, '') LIKE :q
      OR COALESCE(staff_notes, '') LIKE :q
    )`);
    bind.q = like;
  }

  return { where: clauses.join(" AND "), bind };
}

export async function listCateringEnquiries(
  params: CateringListParams | CateringStatus | "all" = {},
): Promise<CateringListResult> {
  await ensureCateringColumns();
  const normalized: CateringListParams =
    typeof params === "string" ? { status: params } : (params ?? {});
  const page = Math.max(1, normalized.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, normalized.pageSize ?? 25));
  const offset = (page - 1) * pageSize;
  const { where, bind } = cateringListWhere(normalized);

  const [rows, totalRow, countRows] = await Promise.all([
    queryRows<CateringRow>(
      `SELECT * FROM catering_enquiries
       WHERE ${where}
       ORDER BY
         CASE WHEN reminder_at IS NOT NULL AND reminder_at <= NOW() AND status IN ('new','contacted','quoted') THEN 0 ELSE 1 END,
         COALESCE(reminder_at, '9999-12-31'),
         event_date ASC,
         created_at DESC
       LIMIT ${pageSize} OFFSET ${offset}`,
      bind,
    ),
    queryOne<RowDataPacket & { n: number }>(
      `SELECT COUNT(*) AS n FROM catering_enquiries WHERE ${where}`,
      bind,
    ),
    queryRows<RowDataPacket & { bucket: string; n: number }>(
      `SELECT 'all' AS bucket, COUNT(*) AS n FROM catering_enquiries
       UNION ALL
       SELECT 'open', COUNT(*) FROM catering_enquiries WHERE status IN ('new','contacted','quoted')
       UNION ALL
       SELECT 'reminders', COUNT(*) FROM catering_enquiries
         WHERE reminder_at IS NOT NULL
           AND reminder_at <= DATE_ADD(NOW(), INTERVAL 1 DAY)
           AND status IN ('new','contacted','quoted')
       UNION ALL
       SELECT status, COUNT(*) FROM catering_enquiries GROUP BY status`,
    ),
  ]);

  const counts = {
    all: 0,
    open: 0,
    reminders: 0,
    new: 0,
    contacted: 0,
    quoted: 0,
    won: 0,
    lost: 0,
    closed: 0,
  };
  for (const row of countRows) {
    if (row.bucket in counts) {
      counts[row.bucket as keyof typeof counts] = Number(row.n);
    }
  }

  return {
    enquiries: rows.map(mapCatering),
    total: Number(totalRow?.n ?? 0),
    page,
    pageSize,
    counts,
  };
}

export async function updateCateringStatus(id: number, status: CateringStatus) {
  await ensureCateringColumns();
  const extras =
    status === "contacted"
      ? `, contacted_at = COALESCE(contacted_at, NOW())`
      : status === "won" || status === "lost" || status === "closed"
        ? `, reminder_at = NULL`
        : "";
  await execute(
    `UPDATE catering_enquiries SET status = :status${extras} WHERE id = :id`,
    { id, status },
  );
  const row = await queryOne<CateringRow>(`SELECT * FROM catering_enquiries WHERE id = :id`, {
    id,
  });
  return row ? mapCatering(row) : null;
}

export async function updateCateringEnquiry(input: {
  id: number;
  status?: CateringStatus;
  staffNotes?: string | null;
  eventLocation?: string | null;
  reminderAt?: string | null;
  markContacted?: boolean;
}) {
  await ensureCateringColumns();
  const existing = await queryOne<CateringRow>(
    `SELECT * FROM catering_enquiries WHERE id = :id`,
    { id: input.id },
  );
  if (!existing) throw new Error("Enquiry not found.");

  let status = input.status ?? existing.status;
  if (input.markContacted && status === "new") status = "contacted";

  const staffNotes =
    input.staffNotes !== undefined
      ? input.staffNotes?.trim() || null
      : (existing.staff_notes ?? null);
  const eventLocation =
    input.eventLocation !== undefined
      ? input.eventLocation?.trim() || null
      : (existing.event_location ?? null);

  let reminderAt: string | null;
  if (input.reminderAt !== undefined) {
    reminderAt = input.reminderAt?.trim() || null;
  } else {
    reminderAt = toIsoDateTime(existing.reminder_at);
  }

  if (status === "won" || status === "lost" || status === "closed") {
    reminderAt = null;
  }

  const markContacted =
    input.markContacted || status === "contacted" || Boolean(existing.contacted_at);

  await execute(
    `UPDATE catering_enquiries SET
       status = :status,
       staff_notes = :staffNotes,
       event_location = :eventLocation,
       reminder_at = :reminderAt,
       contacted_at = CASE
         WHEN :markContacted = 1 THEN COALESCE(contacted_at, NOW())
         ELSE contacted_at
       END
     WHERE id = :id`,
    {
      id: input.id,
      status,
      staffNotes,
      eventLocation,
      reminderAt,
      markContacted: markContacted ? 1 : 0,
    },
  );

  const row = await queryOne<CateringRow>(`SELECT * FROM catering_enquiries WHERE id = :id`, {
    id: input.id,
  });
  return row ? mapCatering(row) : null;
}
