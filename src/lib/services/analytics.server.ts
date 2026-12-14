import type { RowDataPacket } from "mysql2";
import { queryOne, queryRows } from "../db.server";
import type { AnalyticsSnapshot } from "../types";

export async function getAnalytics(): Promise<AnalyticsSnapshot> {
  const salesRows = await queryRows<
    RowDataPacket & { day_label: string; revenue: string | number; orders: number }
  >(
    `SELECT DATE_FORMAT(placed_at, '%a') AS day_label,
      COALESCE(SUM(total), 0) AS revenue,
      COUNT(*) AS orders
     FROM orders
     WHERE status <> 'cancelled'
       AND NOT (payment_method = 'card' AND COALESCE(payment_received, 0) = 0)
       AND placed_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
     GROUP BY DATE(placed_at), DATE_FORMAT(placed_at, '%a')
     ORDER BY DATE(placed_at)`,
  );

  const salesByDay = salesRows.map((r) => ({
    day: r.day_label,
    revenue: Number(r.revenue),
    orders: Number(r.orders),
  }));

  const paymentRows = await queryRows<
    RowDataPacket & { payment_method: string; cnt: number }
  >(
    `SELECT payment_method, COUNT(*) AS cnt
     FROM orders
     WHERE status <> 'cancelled'
     GROUP BY payment_method`,
  );
  const paymentTotal = paymentRows.reduce((s, r) => s + Number(r.cnt), 0) || 1;
  const paymentBreakdown = paymentRows.map((r) => ({
    method: r.payment_method === "momo" ? "Mobile Money" : "Cash on Delivery",
    value: Math.round((Number(r.cnt) / paymentTotal) * 100),
  }));

  const popularRows = await queryRows<
    RowDataPacket & { meal_title: string; orders: number }
  >(
    `SELECT meal_title, COUNT(*) AS orders
     FROM orders
     WHERE status <> 'cancelled'
     GROUP BY meal_title
     ORDER BY orders DESC
     LIMIT 6`,
  );
  const popularMeals = popularRows.map((r) => ({
    name: r.meal_title.split(" with ")[0] ?? r.meal_title,
    orders: Number(r.orders),
  }));

  const retention = await queryOne<
    RowDataPacket & { new_customers: number; returning_customers: number; total: number }
  >(
    `SELECT
      SUM(CASE WHEN order_count = 1 THEN 1 ELSE 0 END) AS new_customers,
      SUM(CASE WHEN order_count > 1 THEN 1 ELSE 0 END) AS returning_customers,
      COUNT(*) AS total
     FROM (
       SELECT phone, COUNT(*) AS order_count
       FROM orders
       WHERE status <> 'cancelled'
       GROUP BY phone
     ) t`,
  );

  const newCustomers = Number(retention?.new_customers ?? 0);
  const returning = Number(retention?.returning_customers ?? 0);
  const total = Number(retention?.total ?? 0) || 1;

  const today = await queryOne<RowDataPacket & { revenue: string | number; pending: number }>(
    `SELECT
      (SELECT COALESCE(SUM(total), 0) FROM orders
        WHERE status <> 'cancelled' AND DATE(placed_at) = CURDATE()
          AND NOT (payment_method = 'card' AND COALESCE(payment_received, 0) = 0)) AS revenue,
      (SELECT COUNT(*) FROM orders WHERE status = 'pending') AS pending`,
  );

  return {
    salesByDay,
    paymentBreakdown,
    popularMeals,
    retention: {
      newCustomers,
      returning,
      repeatRate: Math.round((returning / total) * 100),
    },
    todayRevenue: Number(today?.revenue ?? 0),
    pendingOrders: Number(today?.pending ?? 0),
  };
}
