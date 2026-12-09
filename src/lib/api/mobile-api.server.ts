import { authenticateStaff } from "../services/staff.server";
import { authenticateCustomer } from "../services/customer-account.server";
import {
  assignRiderToOrder,
  getCustomerOrderTracking,
  getDeliveryOrderById,
  issueApiToken,
  listCustomerOrders,
  listRiderBoard,
  markOrderPickedUp,
  resolveApiToken,
  riderAcceptOrder,
  riderMarkDelivered,
  toTrackingPayload,
  updateRiderLocation,
} from "../services/delivery.server";
import { queryOne } from "../db.server";
import type { RowDataPacket } from "mysql2";
import {
  assertRateLimit,
  clientKeyFromHeaders,
  corsOriginForRequest,
} from "../security.server";

function json(data: unknown, status = 200, request?: Request) {
  const headers: Record<string, string> = {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-headers": "Authorization, Content-Type",
    "access-control-allow-methods": "GET, POST, OPTIONS",
  };
  if (request) {
    const origin = corsOriginForRequest(request);
    if (origin) {
      headers["access-control-allow-origin"] = origin;
      headers.vary = "Origin";
    }
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function bearer(request: Request) {
  const h = request.headers.get("authorization") || "";
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m?.[1]?.trim() || null;
}

async function readBody(request: Request) {
  try {
    return (await request.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

async function requireStaffToken(
  request: Request,
  roles?: string[],
  opts?: { allowElevated?: boolean },
) {
  const token = bearer(request);
  if (!token) return null;
  const resolved = await resolveApiToken(token);
  if (!resolved || resolved.subjectType !== "staff") return null;
  const row = await queryOne<
    RowDataPacket & { id: number; role: string; name: string; active: number }
  >(`SELECT id, role, name, active FROM staff_users WHERE id = :id`, {
    id: resolved.subjectId,
  });
  if (!row || !row.active) return null;
  if (roles) {
    const allowElevated = opts?.allowElevated !== false;
    const elevated =
      allowElevated && (row.role === "admin" || row.role === "manager");
    if (!roles.includes(row.role) && !elevated) return null;
  }
  return { id: row.id, role: row.role, name: row.name };
}

async function requireCustomerToken(request: Request) {
  const token = bearer(request);
  if (!token) return null;
  const resolved = await resolveApiToken(token);
  if (!resolved || resolved.subjectType !== "customer") return null;
  const row = await queryOne<RowDataPacket & { id: number; blocked: number }>(
    `SELECT id, COALESCE(blocked, 0) AS blocked FROM customers WHERE id = :id LIMIT 1`,
    { id: resolved.subjectId },
  );
  if (!row || Number(row.blocked) === 1) return null;
  return { id: row.id };
}

/**
 * Mobile / third-party REST surface under /api/v1/*
 * Handled from server.ts before the TanStack Start app.
 */
export async function handleMobileApi(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/v1")) return null;

  if (request.method === "OPTIONS") {
    return json({ ok: true }, 200, request);
  }

  const path = url.pathname.replace(/\/+$/, "") || "/";
  const ip = clientKeyFromHeaders(request.headers, url.hostname);

  try {
    // POST /api/v1/auth/staff-login { email, password }
    if (path === "/api/v1/auth/staff-login" && request.method === "POST") {
      const body = await readBody(request);
      const email = String(body.email ?? "");
      assertRateLimit(`api-staff-login:${ip}:${email.toLowerCase()}`, 10, 15 * 60_000);
      const password = String(body.password ?? "");
      const user = await authenticateStaff(email, password);
      if (!user) return json({ error: "Invalid email or password." }, 401, request);
      const issued = await issueApiToken({
        subjectType: "staff",
        subjectId: user.id,
        label: "mobile-staff",
        daysValid: 14,
      });
      return json(
        {
          token: issued.token,
          expiresInDays: issued.expiresInDays,
          user: { id: user.id, name: user.name, email: user.email, role: user.role },
        },
        200,
        request,
      );
    }

    // POST /api/v1/auth/customer-login { identifier, password }
    if (path === "/api/v1/auth/customer-login" && request.method === "POST") {
      const body = await readBody(request);
      const identifier = String(body.identifier ?? "");
      assertRateLimit(`api-customer-login:${ip}:${identifier.toLowerCase()}`, 10, 15 * 60_000);
      const password = String(body.password ?? "");
      const user = await authenticateCustomer(identifier, password);
      if (!user) return json({ error: "Invalid phone/email or password." }, 401, request);
      const issued = await issueApiToken({
        subjectType: "customer",
        subjectId: user.customerId,
        label: "mobile-customer",
        daysValid: 14,
      });
      return json(
        {
          token: issued.token,
          expiresInDays: issued.expiresInDays,
          user: {
            id: user.customerId,
            name: user.name,
            phone: user.phone,
            email: user.email,
          },
        },
        200,
        request,
      );
    }

    // GET /api/v1/rider/board
    if (path === "/api/v1/rider/board" && request.method === "GET") {
      const staff = await requireStaffToken(request, ["rider"], { allowElevated: false });
      if (!staff) return json({ error: "Unauthorized" }, 401, request);
      const board = await listRiderBoard(staff.id);
      return json(
        {
          available: board.available.map(toTrackingPayload),
          active: board.active.map(toTrackingPayload),
          recent: board.recent.map(toTrackingPayload),
        },
        200,
        request,
      );
    }

    // POST /api/v1/rider/orders/:id/accept
    {
      const m = path.match(/^\/api\/v1\/rider\/orders\/(\d+)\/accept$/);
      if (m && request.method === "POST") {
        const staff = await requireStaffToken(request, ["rider"], { allowElevated: false });
        if (!staff) return json({ error: "Unauthorized" }, 401, request);
        const order = await riderAcceptOrder(Number(m[1]), staff.id);
        return json({ order: order ? toTrackingPayload(order) : null }, 200, request);
      }
    }

    // POST /api/v1/rider/orders/:id/pickup
    {
      const m = path.match(/^\/api\/v1\/rider\/orders\/(\d+)\/pickup$/);
      if (m && request.method === "POST") {
        const staff = await requireStaffToken(request, ["rider"], { allowElevated: false });
        if (!staff) return json({ error: "Unauthorized" }, 401, request);
        const order = await markOrderPickedUp(Number(m[1]), { riderId: staff.id });
        return json({ order: order ? toTrackingPayload(order) : null }, 200, request);
      }
    }

    // POST /api/v1/rider/orders/:id/location { lat, lng }
    {
      const m = path.match(/^\/api\/v1\/rider\/orders\/(\d+)\/location$/);
      if (m && request.method === "POST") {
        const staff = await requireStaffToken(request, ["rider"], { allowElevated: false });
        if (!staff) return json({ error: "Unauthorized" }, 401, request);
        const body = await readBody(request);
        const order = await updateRiderLocation(
          Number(m[1]),
          staff.id,
          Number(body.lat),
          Number(body.lng),
        );
        return json({ order: order ? toTrackingPayload(order) : null }, 200, request);
      }
    }

    // POST /api/v1/rider/orders/:id/deliver
    {
      const m = path.match(/^\/api\/v1\/rider\/orders\/(\d+)\/deliver$/);
      if (m && request.method === "POST") {
        const staff = await requireStaffToken(request, ["rider"], { allowElevated: false });
        if (!staff) return json({ error: "Unauthorized" }, 401, request);
        const order = await riderMarkDelivered(Number(m[1]), staff.id);
        return json({ order: order ? toTrackingPayload(order) : null }, 200, request);
      }
    }

    // Customer orders
    if (path === "/api/v1/customer/orders" && request.method === "GET") {
      const customer = await requireCustomerToken(request);
      if (!customer) return json({ error: "Unauthorized" }, 401, request);
      const orders = await listCustomerOrders(customer.id);
      return json({ orders: orders.map(toTrackingPayload) }, 200, request);
    }

    {
      const m = path.match(/^\/api\/v1\/customer\/orders\/([^/]+)$/);
      if (m && request.method === "GET") {
        const customer = await requireCustomerToken(request);
        if (!customer) return json({ error: "Unauthorized" }, 401, request);
        const order = await getCustomerOrderTracking(customer.id, decodeURIComponent(m[1]));
        return json({ order: toTrackingPayload(order) }, 200, request);
      }
    }

    // POST /api/v1/ops/orders/:id/assign { riderId }
    {
      const m = path.match(/^\/api\/v1\/ops\/orders\/(\d+)\/assign$/);
      if (m && request.method === "POST") {
        const staff = await requireStaffToken(request, ["staff", "kitchen", "manager", "admin"]);
        if (!staff) return json({ error: "Unauthorized" }, 401, request);
        const body = await readBody(request);
        const order = await assignRiderToOrder(Number(m[1]), Number(body.riderId));
        return json({ order: order ? toTrackingPayload(order) : null }, 200, request);
      }
    }

    // POST /api/v1/ops/orders/:id/handoff
    {
      const m = path.match(/^\/api\/v1\/ops\/orders\/(\d+)\/handoff$/);
      if (m && request.method === "POST") {
        const staff = await requireStaffToken(request, ["staff", "kitchen", "manager", "admin"]);
        if (!staff) return json({ error: "Unauthorized" }, 401, request);
        const order = await markOrderPickedUp(Number(m[1]), { staffId: staff.id });
        return json({ order: order ? toTrackingPayload(order) : null }, 200, request);
      }
    }

    // GET /api/v1/health
    if (path === "/api/v1/health" && request.method === "GET") {
      return json({ ok: true, service: "table-theory", version: "1" }, 200, request);
    }

    // Pesapal IPN — GET or POST /api/v1/payments/pesapal/ipn
    if (path === "/api/v1/payments/pesapal/ipn" && (request.method === "GET" || request.method === "POST")) {
      assertRateLimit(`pesapal-ipn:${ip}`, 60, 60_000);
      let orderTrackingId = url.searchParams.get("OrderTrackingId") || url.searchParams.get("orderTrackingId") || "";
      let merchantReference =
        url.searchParams.get("OrderMerchantReference") ||
        url.searchParams.get("orderMerchantReference") ||
        "";
      let notificationType =
        url.searchParams.get("OrderNotificationType") ||
        url.searchParams.get("orderNotificationType") ||
        "IPNCHANGE";

      if (request.method === "POST") {
        const body = await readBody(request);
        orderTrackingId =
          orderTrackingId ||
          String(body.OrderTrackingId ?? body.orderTrackingId ?? "").trim();
        merchantReference =
          merchantReference ||
          String(body.OrderMerchantReference ?? body.orderMerchantReference ?? "").trim();
        notificationType =
          String(body.OrderNotificationType ?? body.orderNotificationType ?? notificationType).trim() ||
          "IPNCHANGE";
      }

      if (!orderTrackingId) {
        return json(
          {
            orderNotificationType: notificationType,
            orderTrackingId: "",
            orderMerchantReference: merchantReference,
            status: 500,
          },
          400,
          request,
        );
      }

      const { confirmPesapalCheckout } = await import("../services/orders.server");
      try {
        const result = await confirmPesapalCheckout({
          orderTrackingId,
          merchantReference: merchantReference || undefined,
        });
        return json(
          {
            orderNotificationType: notificationType,
            orderTrackingId,
            orderMerchantReference: result.orderNo,
            status: 200,
          },
          200,
          request,
        );
      } catch (err) {
        console.error("Pesapal IPN failed", err);
        return json(
          {
            orderNotificationType: notificationType,
            orderTrackingId,
            orderMerchantReference: merchantReference,
            status: 500,
          },
          200,
          request,
        );
      }
    }

    // GET single order for rider by id — only unassigned pool or own assignment
    {
      const m = path.match(/^\/api\/v1\/rider\/orders\/(\d+)$/);
      if (m && request.method === "GET") {
        const staff = await requireStaffToken(request, ["rider"], { allowElevated: false });
        if (!staff) return json({ error: "Unauthorized" }, 401, request);
        const order = await getDeliveryOrderById(Number(m[1]));
        const allowed =
          order &&
          (order.riderId === staff.id ||
            (order.status === "confirmed" && !order.riderId));
        if (!allowed) return json({ error: "Not found" }, 404, request);
        return json({ order: toTrackingPayload(order) }, 200, request);
      }
    }

    return json({ error: "Not found", path }, 404, request);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    const status = (err as Error & { status?: number }).status === 429 ? 429 : 400;
    return json({ error: message }, status, request);
  }
}
