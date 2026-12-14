import type { RowDataPacket } from "mysql2";
import {
  addDaysISO,
  isTodayOrderCutoffPassed,
  normalizeServiceDate,
  todayInTimezone,
} from "../datetime";
import { execute, queryOne, queryRows } from "../db.server";
import type { PaymentMethod } from "../types";
import { ensureFeatureSchema } from "./feature-schema.server";
import { getPesapalTransactionStatus } from "./pesapal.server";
import { getAppSettings } from "./settings.server";

/* ───────────────────────── Payment reconciliation ───────────────────────── */

export type PaymentIssue = {
  id: number;
  orderNo: string;
  customerName: string;
  phone: string;
  total: number;
  currencyCode: string;
  payment: PaymentMethod;
  status: string;
  paymentReceived: boolean;
  paymentReceivedAt: string | null;
  reference: string | null;
  refundedAt: string | null;
  refundNote: string | null;
  placedAt: string;
  kind: "paid_cancelled" | "unpaid_online";
};

type IssueRow = RowDataPacket & {
  id: number;
  order_no: string;
  customer_name: string;
  phone: string;
  total: string | number;
  currency_code: string;
  payment_method: PaymentMethod;
  status: string;
  payment_received: number;
  payment_received_at: Date | string | null;
  stripe_session_id: string | null;
  refunded_at: Date | string | null;
  refund_note: string | null;
  placed_at: Date | string;
};

const iso = (v: Date | string | null) =>
  v == null ? null : typeof v === "string" ? v : new Date(v).toISOString();

function mapIssue(r: IssueRow): PaymentIssue {
  return {
    id: r.id,
    orderNo: r.order_no,
    customerName: r.customer_name,
    phone: r.phone,
    total: Number(r.total),
    currencyCode: r.currency_code,
    payment: r.payment_method,
    status: r.status,
    paymentReceived: Boolean(r.payment_received),
    paymentReceivedAt: iso(r.payment_received_at),
    reference: r.stripe_session_id,
    refundedAt: iso(r.refunded_at),
    refundNote: r.refund_note,
    placedAt: iso(r.placed_at) ?? "",
    kind: r.payment_received ? "paid_cancelled" : "unpaid_online",
  };
}

/**
 * Orders where money and order state disagree:
 * - paid but cancelled (needs a refund, or reopening)
 * - online checkouts still unpaid in the last 3 days (customer may have paid; re-check)
 */
export async function listPaymentIssues(): Promise<PaymentIssue[]> {
  await ensureFeatureSchema();
  const rows = await queryRows<IssueRow>(
    `SELECT id, order_no, customer_name, phone, total, currency_code, payment_method, status,
        payment_received, payment_received_at, stripe_session_id, refunded_at, refund_note, placed_at
     FROM orders
     WHERE (status = 'cancelled' AND payment_received = 1 AND payment_method <> 'cod')
        OR (payment_method = 'card' AND payment_received = 0
            AND placed_at >= DATE_SUB(NOW(), INTERVAL 3 DAY))
     ORDER BY (refunded_at IS NULL) DESC, placed_at DESC
     LIMIT 200`,
  );
  return rows.map(mapIssue);
}

/** Ask Pesapal for the live status of an order's payment and record it if completed. */
export async function recheckOrderPayment(orderId: number) {
  await ensureFeatureSchema();
  const row = await queryOne<IssueRow>(`SELECT * FROM orders WHERE id = :id`, {
    id: orderId,
  });
  if (!row) throw new Error("Order not found.");
  if (row.payment_method !== "card") {
    throw new Error("Only online payments can be re-checked with the gateway.");
  }
  if (row.payment_received)
    return { status: "paid" as const, message: "Already marked paid." };
  const settings = await getAppSettings();
  if (settings.onlinePaymentProvider !== "pesapal") {
    throw new Error(
      "Re-check is available for Pesapal payments. Check Flutterwave in its dashboard.",
    );
  }
  if (!row.stripe_session_id) {
    throw new Error(
      "No Pesapal tracking id stored — the checkout never started.",
    );
  }

  const verified = await getPesapalTransactionStatus(row.stripe_session_id);
  const desc = (verified.payment_status_description || "").toUpperCase();
  if (desc === "COMPLETED" || verified.status_code === 1) {
    const { confirmPesapalCheckout } = await import("./orders.server");
    await confirmPesapalCheckout({
      orderTrackingId: row.stripe_session_id,
      merchantReference: row.order_no,
    });
    return {
      status: "paid" as const,
      message: "Pesapal confirms payment — order marked paid.",
    };
  }
  return {
    status: "unpaid" as const,
    message: `Pesapal status: ${verified.payment_status_description || "not paid yet"}.`,
  };
}

export async function markOrderRefunded(input: {
  orderId: number;
  note: string;
  staffName: string;
}) {
  await ensureFeatureSchema();
  const note = input.note.trim();
  if (note.length < 3)
    throw new Error("Add a short refund note (method, reference).");
  const res = await execute(
    `UPDATE orders SET refunded_at = NOW(), refund_note = :note
     WHERE id = :id AND payment_received = 1 AND refunded_at IS NULL`,
    { id: input.orderId, note: `${note} — ${input.staffName}`.slice(0, 255) },
  );
  if (Number(res.affectedRows ?? 0) === 0) {
    throw new Error("Order is not paid, or is already marked refunded.");
  }
  return { ok: true as const };
}

/* ───────────────────────── Kitchen prep & rider sheets ───────────────────────── */

export type PrepSheet = {
  serviceDate: string;
  totals: {
    orders: number;
    plates: number;
    codToCollect: number;
    unpaidPrepay: number;
  };
  byMeal: Array<{ mealTitle: string; plates: number; orders: number }>;
  byZone: Array<{ zone: string; plates: number; orders: number }>;
  routes: Array<{
    riderName: string;
    stops: Array<{
      orderNo: string;
      customerName: string;
      phone: string;
      zone: string;
      address: string;
      mealTitle: string;
      quantity: number;
      payment: PaymentMethod;
      paid: boolean;
      collect: number;
      notes: string | null;
      status: string;
    }>;
  }>;
};

export async function getPrepSheet(serviceDate?: string): Promise<PrepSheet> {
  await ensureFeatureSchema();
  const settings = await getAppSettings();
  const date = (serviceDate || "").match(/^\d{4}-\d{2}-\d{2}$/)
    ? serviceDate!
    : todayInTimezone(settings.timezone);

  const rows = await queryRows<
    RowDataPacket & {
      order_no: string;
      customer_name: string;
      phone: string;
      address: string;
      address_detail: string | null;
      meal_title: string;
      quantity: number;
      payment_method: PaymentMethod;
      payment_received: number;
      total: string | number;
      notes: string | null;
      status: string;
      zone: string | null;
      rider_name: string | null;
    }
  >(
    `SELECT o.order_no, o.customer_name, o.phone, o.address, o.address_detail, o.meal_title,
        o.quantity, o.payment_method, o.payment_received, o.total, o.notes, o.status,
        dl.name AS zone, s.name AS rider_name
     FROM orders o
     LEFT JOIN delivery_locations dl ON dl.id = o.delivery_location_id
     LEFT JOIN staff_users s ON s.id = o.rider_id
     WHERE o.service_date = :date AND o.status <> 'cancelled'
       AND NOT (o.payment_method = 'card' AND o.payment_received = 0)
     ORDER BY rider_name IS NULL, rider_name, zone, o.placed_at`,
    { date },
  );

  const byMeal = new Map<string, { plates: number; orders: number }>();
  const byZone = new Map<string, { plates: number; orders: number }>();
  const routes = new Map<string, PrepSheet["routes"][number]["stops"]>();
  const totals = { orders: 0, plates: 0, codToCollect: 0, unpaidPrepay: 0 };

  for (const r of rows) {
    const zone = r.zone || "No zone";
    const qty = Number(r.quantity);
    const total = Number(r.total);
    const paid = Boolean(r.payment_received);
    const collect = r.payment_method === "cod" && !paid ? total : 0;
    totals.orders += 1;
    totals.plates += qty;
    totals.codToCollect += collect;
    if (r.payment_method !== "cod" && !paid) totals.unpaidPrepay += 1;

    const m = byMeal.get(r.meal_title) ?? { plates: 0, orders: 0 };
    m.plates += qty;
    m.orders += 1;
    byMeal.set(r.meal_title, m);
    const z = byZone.get(zone) ?? { plates: 0, orders: 0 };
    z.plates += qty;
    z.orders += 1;
    byZone.set(zone, z);

    const rider = r.rider_name || "Unassigned";
    const stops = routes.get(rider) ?? [];
    stops.push({
      orderNo: r.order_no,
      customerName: r.customer_name,
      phone: r.phone,
      zone,
      address: r.address_detail || r.address,
      mealTitle: r.meal_title,
      quantity: qty,
      payment: r.payment_method,
      paid,
      collect,
      notes: r.notes,
      status: r.status,
    });
    routes.set(rider, stops);
  }

  return {
    serviceDate: date,
    totals,
    byMeal: [...byMeal].map(([mealTitle, v]) => ({ mealTitle, ...v })),
    byZone: [...byZone]
      .map(([zone, v]) => ({ zone, ...v }))
      .sort((a, b) => b.plates - a.plates),
    routes: [...routes].map(([riderName, stops]) => ({ riderName, stops })),
  };
}

/* ───────────────────────── Order again ───────────────────────── */

export async function getReorderDefaults(customerId: number) {
  const row = await queryOne<
    RowDataPacket & {
      quantity: number;
      payment_method: PaymentMethod;
      delivery_location_id: number | null;
      address_detail: string | null;
      notes: string | null;
    }
  >(
    `SELECT quantity, payment_method, delivery_location_id, address_detail, notes
     FROM orders WHERE customer_id = :customerId AND status <> 'cancelled'
     ORDER BY placed_at DESC LIMIT 1`,
    { customerId },
  );
  if (!row) return null;
  return {
    quantity: Number(row.quantity) || 1,
    payment: row.payment_method,
    locationId: row.delivery_location_id,
    addressDetail: row.address_detail ?? "",
    notes: row.notes ?? "",
  };
}

/* ───────────────────────── Weekly meal plans ───────────────────────── */

export type MealPlanRecord = {
  id: number;
  customerId: number;
  customerName?: string;
  phone?: string;
  /** ISO weekdays: 1 = Monday … 7 = Sunday */
  weekdays: number[];
  quantity: number;
  locationId: number;
  locationName: string | null;
  addressDetail: string;
  payment: "momo" | "cod";
  notes: string | null;
  active: boolean;
  createdAt: string;
};

type PlanRow = RowDataPacket & {
  id: number;
  customer_id: number;
  customer_name?: string;
  phone?: string;
  weekdays: string;
  quantity: number;
  delivery_location_id: number;
  location_name: string | null;
  address_detail: string;
  payment_method: "momo" | "cod";
  notes: string | null;
  active: number;
  created_at: Date | string;
};

function parseWeekdays(raw: string) {
  return [...new Set(raw.split(",").map(Number))]
    .filter((d) => Number.isInteger(d) && d >= 1 && d <= 7)
    .sort();
}

function mapPlan(r: PlanRow): MealPlanRecord {
  return {
    id: r.id,
    customerId: r.customer_id,
    customerName: r.customer_name,
    phone: r.phone,
    weekdays: parseWeekdays(r.weekdays),
    quantity: Number(r.quantity),
    locationId: r.delivery_location_id,
    locationName: r.location_name,
    addressDetail: r.address_detail,
    payment: r.payment_method,
    notes: r.notes,
    active: Boolean(r.active),
    createdAt: iso(r.created_at) ?? "",
  };
}

const PLAN_SELECT = `SELECT p.*, dl.name AS location_name, c.name AS customer_name, c.phone
  FROM meal_plans p
  LEFT JOIN delivery_locations dl ON dl.id = p.delivery_location_id
  LEFT JOIN customers c ON c.id = p.customer_id`;

export async function listMealPlans(
  customerId?: number,
): Promise<MealPlanRecord[]> {
  await ensureFeatureSchema();
  const rows = await queryRows<PlanRow>(
    `${PLAN_SELECT} ${customerId ? "WHERE p.customer_id = :customerId" : ""}
     ORDER BY p.active DESC, p.created_at DESC LIMIT 300`,
    customerId ? { customerId } : {},
  );
  return rows.map(mapPlan);
}

export async function saveMealPlan(input: {
  customerId: number;
  id?: number;
  weekdays: number[];
  quantity: number;
  locationId: number;
  addressDetail: string;
  payment: "momo" | "cod";
  notes?: string;
  active?: boolean;
}) {
  await ensureFeatureSchema();
  const weekdays = parseWeekdays(input.weekdays.join(","));
  if (weekdays.length === 0) throw new Error("Pick at least one day.");
  const quantity = Math.max(1, Math.min(20, Math.floor(input.quantity)));
  const settings = await getAppSettings();
  if (input.payment === "cod" && quantity > settings.codMaxQuantity) {
    throw new Error(
      `Cash on delivery is limited to ${settings.codMaxQuantity} plate(s). Choose Mobile Money.`,
    );
  }
  const detail = input.addressDetail.trim();
  if (detail.length < 3)
    throw new Error("Add delivery details (plot, landmark…).");
  const loc = await queryOne<RowDataPacket>(
    `SELECT id FROM delivery_locations WHERE id = :id AND active = 1`,
    { id: input.locationId },
  );
  if (!loc) throw new Error("Choose a valid delivery location.");

  const params = {
    customerId: input.customerId,
    weekdays: weekdays.join(","),
    quantity,
    locationId: input.locationId,
    detail: detail.slice(0, 255),
    payment: input.payment,
    notes: input.notes?.trim().slice(0, 255) || null,
    active: input.active === false ? 0 : 1,
  };
  if (input.id) {
    const res = await execute(
      `UPDATE meal_plans SET weekdays = :weekdays, quantity = :quantity,
         delivery_location_id = :locationId, address_detail = :detail,
         payment_method = :payment, notes = :notes, active = :active
       WHERE id = :id AND customer_id = :customerId`,
      { ...params, id: input.id },
    );
    if (Number(res.affectedRows ?? 0) === 0) throw new Error("Plan not found.");
  } else {
    const open = await queryOne<RowDataPacket & { n: number }>(
      `SELECT COUNT(*) AS n FROM meal_plans WHERE customer_id = :customerId AND active = 1`,
      { customerId: input.customerId },
    );
    if (Number(open?.n ?? 0) >= 3)
      throw new Error("You can have up to 3 active plans.");
    await execute(
      `INSERT INTO meal_plans
        (customer_id, weekdays, quantity, delivery_location_id, address_detail, payment_method, notes, active)
       VALUES (:customerId, :weekdays, :quantity, :locationId, :detail, :payment, :notes, :active)`,
      params,
    );
  }
  return listMealPlans(input.customerId);
}

export async function setMealPlanActive(
  id: number,
  active: boolean,
  customerId?: number,
) {
  await ensureFeatureSchema();
  await execute(
    `UPDATE meal_plans SET active = :active
     WHERE id = :id ${customerId ? "AND customer_id = :customerId" : ""}`,
    { id, active: active ? 1 : 0, ...(customerId ? { customerId } : {}) },
  );
}

/** ISO weekday (1 = Mon … 7 = Sun) of a YYYY-MM-DD date. */
function isoWeekday(date: string) {
  const d = new Date(`${date}T12:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

/**
 * Create orders for active plans on a service date. Idempotent: each (plan, date)
 * is recorded in meal_plan_runs, so re-running never double-orders.
 */
export async function runMealPlansForDate(serviceDate: string) {
  await ensureFeatureSchema();
  const settings = await getAppSettings();
  const result = {
    date: serviceDate,
    created: 0,
    skipped: 0,
    failed: 0,
    messages: [] as string[],
  };
  if (!settings.acceptingOrders) {
    result.messages.push("Orders are paused — plans not run.");
    return result;
  }
  if (
    isTodayOrderCutoffPassed(
      serviceDate,
      settings.orderCutoffTime,
      settings.timezone,
    )
  ) {
    result.messages.push("Cutoff has passed for this date.");
    return result;
  }
  const meal = await queryOne<RowDataPacket & { id: number; title: string }>(
    `SELECT id, title FROM meals
     WHERE service_date = :date AND available = 1 AND deleted_at IS NULL
     ORDER BY is_popular DESC, id ASC LIMIT 1`,
    { date: serviceDate },
  );
  if (!meal) {
    result.messages.push(`No plate is published for ${serviceDate} yet.`);
    return result;
  }

  const weekday = isoWeekday(serviceDate);
  const plans = await queryRows<
    PlanRow & { email: string | null; blocked: number }
  >(
    `SELECT p.*, c.name AS customer_name, c.phone, c.email, COALESCE(c.blocked, 0) AS blocked
     FROM meal_plans p JOIN customers c ON c.id = p.customer_id
     WHERE p.active = 1 AND FIND_IN_SET(:weekday, p.weekdays) > 0`,
    { weekday: String(weekday) },
  );

  const { placeDailyOrder } = await import("./orders.server");
  for (const p of plans) {
    // Claim the (plan, date) slot first — concurrent runs can't both order.
    const claim = await execute(
      `INSERT IGNORE INTO meal_plan_runs (plan_id, service_date) VALUES (:planId, :date)`,
      { planId: p.id, date: serviceDate },
    );
    if (Number(claim.affectedRows ?? 0) === 0) {
      result.skipped += 1;
      continue;
    }
    try {
      if (p.blocked) throw new Error("Customer is blocked.");
      if (!p.phone) throw new Error("Customer has no phone number.");
      const placed = await placeDailyOrder({
        mealId: meal.id,
        quantity: p.quantity,
        payment: p.payment_method,
        locationId: p.delivery_location_id,
        addressDetail: p.address_detail,
        phone: p.phone,
        email: p.email ?? undefined,
        customerName: p.customer_name,
        notes: [`Weekly plan #${p.id}`, p.notes].filter(Boolean).join(" · "),
        planContext: { customerId: p.customer_id, mealPlanId: p.id },
      });
      await execute(
        `UPDATE meal_plan_runs SET order_id = :orderId, note = 'ordered'
         WHERE plan_id = :planId AND service_date = :date`,
        { orderId: placed.id, planId: p.id, date: serviceDate },
      );
      result.created += 1;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "failed";
      await execute(
        `UPDATE meal_plan_runs SET note = :note WHERE plan_id = :planId AND service_date = :date`,
        { note: msg.slice(0, 255), planId: p.id, date: serviceDate },
      ).catch(() => undefined);
      result.failed += 1;
      result.messages.push(`Plan #${p.id} (${p.customer_name}): ${msg}`);
    }
  }
  return result;
}

/** Today (if before cutoff) and tomorrow. */
export async function runDueMealPlans() {
  const settings = await getAppSettings();
  const today = todayInTimezone(settings.timezone);
  const out = [];
  for (const date of [today, addDaysISO(today, 1)]) {
    out.push(await runMealPlansForDate(normalizeServiceDate(date)));
  }
  return out;
}

let schedulerStarted = false;

/** Background runner for the Node server: checks plans every 30 minutes. */
export function startMealPlanScheduler() {
  if (schedulerStarted || process.env.DISABLE_MEAL_PLAN_SCHEDULER === "1")
    return;
  schedulerStarted = true;
  const tick = () =>
    runDueMealPlans()
      .then((runs) => {
        const created = runs.reduce((n, r) => n + r.created, 0);
        if (created) console.info(`[meal-plans] created ${created} order(s)`);
      })
      .catch((err) => console.error("[meal-plans] run failed", err));
  setTimeout(tick, 60_000);
  setInterval(tick, 30 * 60_000).unref?.();
}
