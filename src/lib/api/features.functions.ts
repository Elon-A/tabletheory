import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireManagerOrAdmin, requireStaffOrAdmin } from "../auth.server";
import { requireCustomerAuth } from "../customer-auth.server";
import { assertRateLimit, clientKeyFromServer } from "../security.server";
import {
  getPrepSheet,
  getReorderDefaults,
  listMealPlans,
  listPaymentIssues,
  markOrderRefunded,
  recheckOrderPayment,
  runDueMealPlans,
  saveMealPlan,
  setMealPlanActive,
} from "../services/operations.server";
import {
  getPublicOrderTracking,
  orderTrackingToken,
  rateDeliveredOrder,
} from "../services/tracking.server";
import { getCustomerOrderTracking } from "../services/delivery.server";

const orderNo = z.string().min(3).max(40);
const token = z.string().min(8).max(64);

// ——— Guest tracking & ratings (link in emails / WhatsApp) ———

export const fetchPublicTracking = createServerFn({ method: "GET" })
  .inputValidator(z.object({ orderNo, token }))
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("track");
    assertRateLimit(`track:${ip}`, 240, 15 * 60_000);
    return getPublicOrderTracking(data.orderNo, data.token);
  });

export const submitOrderRating = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      orderNo,
      token,
      rating: z.number().int().min(1).max(5),
      comment: z.string().max(1000).optional(),
    }),
  )
  .handler(async ({ data }) => {
    const ip = await clientKeyFromServer("rate");
    assertRateLimit(
      `rate:${ip}`,
      20,
      60 * 60_000,
      "Too many ratings. Please try later.",
    );
    return rateDeliveredOrder(data);
  });

/** Signed-in customers get the same token so their tracking page can show the rating form. */
export const fetchMyTrackingToken = createServerFn({ method: "GET" })
  .inputValidator(z.object({ orderNo }))
  .handler(async ({ data }) => {
    const user = await requireCustomerAuth();
    await getCustomerOrderTracking(user.customerId, data.orderNo); // ownership check
    return { token: orderTrackingToken(data.orderNo) };
  });

// ——— Order again & weekly plans (customer) ———

export const fetchReorderDefaults = createServerFn({ method: "GET" }).handler(
  async () => {
    const user = await requireCustomerAuth();
    return getReorderDefaults(user.customerId);
  },
);

export const fetchMyMealPlans = createServerFn({ method: "GET" }).handler(
  async () => {
    const user = await requireCustomerAuth();
    return listMealPlans(user.customerId);
  },
);

export const saveMyMealPlan = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.number().int().positive().optional(),
      weekdays: z.array(z.number().int().min(1).max(7)).min(1).max(7),
      quantity: z.number().int().min(1).max(20),
      locationId: z.number().int().positive(),
      addressDetail: z.string().min(3).max(255),
      payment: z.enum(["momo", "cod"]),
      notes: z.string().max(255).optional(),
      active: z.boolean().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireCustomerAuth();
    return saveMealPlan({ ...data, customerId: user.customerId });
  });

export const toggleMyMealPlan = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({ id: z.number().int().positive(), active: z.boolean() }),
  )
  .handler(async ({ data }) => {
    const user = await requireCustomerAuth();
    await setMealPlanActive(data.id, data.active, user.customerId);
    return listMealPlans(user.customerId);
  });

// ——— Staff / admin operations ———

export const fetchPrepSheet = createServerFn({ method: "GET" })
  .inputValidator(z.object({ serviceDate: z.string().max(10).optional() }))
  .handler(async ({ data }) => {
    await requireStaffOrAdmin();
    return getPrepSheet(data.serviceDate);
  });

export const fetchPaymentIssues = createServerFn({ method: "GET" }).handler(
  async () => {
    await requireManagerOrAdmin();
    return listPaymentIssues();
  },
);

export const recheckPayment = createServerFn({ method: "POST" })
  .inputValidator(z.object({ orderId: z.number().int().positive() }))
  .handler(async ({ data }) => {
    await requireManagerOrAdmin();
    return recheckOrderPayment(data.orderId);
  });

export const markRefunded = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      orderId: z.number().int().positive(),
      note: z.string().min(3).max(200),
    }),
  )
  .handler(async ({ data }) => {
    const user = await requireManagerOrAdmin();
    return markOrderRefunded({ ...data, staffName: user.name });
  });

export const fetchAllMealPlans = createServerFn({ method: "GET" }).handler(
  async () => {
    await requireManagerOrAdmin();
    return listMealPlans();
  },
);

export const adminToggleMealPlan = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({ id: z.number().int().positive(), active: z.boolean() }),
  )
  .handler(async ({ data }) => {
    await requireManagerOrAdmin();
    await setMealPlanActive(data.id, data.active);
    return listMealPlans();
  });

export const runMealPlansNow = createServerFn({ method: "POST" }).handler(
  async () => {
    await requireManagerOrAdmin();
    return runDueMealPlans();
  },
);
