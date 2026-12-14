import { createHmac, timingSafeEqual } from "node:crypto";
import type { RowDataPacket } from "mysql2";
import { execute, queryOne } from "../db.server";
import { loadEnvFile } from "../env.server";
import { getSessionSecret } from "../security.server";
import { siteOrigin } from "../seo";
import type { OrderStatus, PaymentMethod } from "../types";
import { getDeliveryOrderByNo } from "./delivery.server";
import { ensureFeatureSchema } from "./feature-schema.server";

/**
 * Guest tracking links: /track/<orderNo>?t=<token>.
 * The token is an HMAC of the order number, so no DB column is needed and links
 * can't be guessed from an order number alone.
 */
export function orderTrackingToken(orderNo: string) {
  return createHmac("sha256", getSessionSecret())
    .update(`track:${orderNo.trim().toUpperCase()}`)
    .digest("base64url")
    .slice(0, 24);
}

export function verifyTrackingToken(orderNo: string, token: string) {
  const expected = Buffer.from(orderTrackingToken(orderNo));
  const given = Buffer.from((token || "").trim());
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export function orderTrackingUrl(orderNo: string, opts?: { rate?: boolean }) {
  loadEnvFile();
  const url = `${siteOrigin()}/track/${encodeURIComponent(orderNo)}?t=${orderTrackingToken(orderNo)}`;
  return opts?.rate ? `${url}#rate` : url;
}

export type PublicOrderTracking = {
  orderNo: string;
  status: OrderStatus;
  mealTitle: string;
  quantity: number;
  total: number;
  currencyCode: string;
  payment: PaymentMethod;
  paymentReceived: boolean;
  address: string;
  locationName: string | null;
  destinationLat: number | null;
  destinationLng: number | null;
  riderName: string | null;
  riderLat: number | null;
  riderLng: number | null;
  riderLocationAt: string | null;
  placedAt: string;
  deliveredAt: string | null;
  rating: { rating: number; comment: string } | null;
};

export async function getPublicOrderTracking(
  orderNo: string,
  token: string,
): Promise<PublicOrderTracking> {
  if (!verifyTrackingToken(orderNo, token))
    throw new Error("This tracking link is not valid.");
  await ensureFeatureSchema();
  const order = await getDeliveryOrderByNo(orderNo);
  if (!order) throw new Error("Order not found.");
  const rated = await queryOne<
    RowDataPacket & { rating: number; comment: string }
  >(`SELECT rating, comment FROM feedback WHERE order_id = :id LIMIT 1`, {
    id: order.id,
  });
  // Deliberately omits phone, customer id, staff notes.
  return {
    orderNo: order.orderNo,
    status: order.status,
    mealTitle: order.mealTitle,
    quantity: order.quantity,
    total: order.total,
    currencyCode: order.currencyCode,
    payment: order.payment,
    paymentReceived: order.paymentReceived,
    address: order.address,
    locationName: order.locationName,
    destinationLat: order.destinationLat,
    destinationLng: order.destinationLng,
    riderName: order.riderName,
    riderLat: order.status === "out_for_delivery" ? order.riderLat : null,
    riderLng: order.status === "out_for_delivery" ? order.riderLng : null,
    riderLocationAt:
      order.status === "out_for_delivery" ? order.riderLocationAt : null,
    placedAt: order.placedAt,
    deliveredAt: order.deliveredAt,
    rating: rated
      ? { rating: Number(rated.rating), comment: rated.comment }
      : null,
  };
}

/** One rating per delivered order, tied to the meal so it shows on the menu. */
export async function rateDeliveredOrder(input: {
  orderNo: string;
  token: string;
  rating: number;
  comment?: string;
}) {
  if (!verifyTrackingToken(input.orderNo, input.token)) {
    throw new Error("This rating link is not valid.");
  }
  const rating = Math.round(input.rating);
  if (rating < 1 || rating > 5) throw new Error("Rating must be 1–5.");
  await ensureFeatureSchema();
  const order = await queryOne<
    RowDataPacket & {
      id: number;
      meal_id: number | null;
      meal_title: string;
      customer_name: string;
      status: OrderStatus;
    }
  >(
    `SELECT id, meal_id, meal_title, customer_name, status FROM orders WHERE order_no = :orderNo`,
    { orderNo: input.orderNo },
  );
  if (!order) throw new Error("Order not found.");
  if (order.status !== "delivered")
    throw new Error("You can rate once your plate is delivered.");

  const comment = (input.comment ?? "").trim().slice(0, 1000) || "(no comment)";
  try {
    await execute(
      `INSERT INTO feedback (meal_id, meal_title, rating, comment, customer_name, order_id)
       VALUES (:mealId, :mealTitle, :rating, :comment, :customerName, :orderId)`,
      {
        mealId: order.meal_id,
        mealTitle: order.meal_title,
        rating,
        comment,
        customerName: (order.customer_name || "Guest").slice(0, 120),
        orderId: order.id,
      },
    );
  } catch (err) {
    if ((err as { code?: string }).code === "ER_DUP_ENTRY") {
      throw new Error("Thanks — this order has already been rated.");
    }
    throw err;
  }
  return { ok: true as const };
}
