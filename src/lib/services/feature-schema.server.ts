import { execute } from "../db.server";

let ready: Promise<void> | null = null;

/**
 * Idempotent schema upgrades for: plate limits, refunds, order ratings, meal plans.
 * Runs once per process (also mirrored in scripts/db-migrate.ts and sql/schema.sql).
 */
export function ensureFeatureSchema(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      const statements = [
        `ALTER TABLE meals ADD COLUMN max_plates INT UNSIGNED NULL`,
        `ALTER TABLE orders ADD COLUMN customer_email VARCHAR(160) NULL`,
        `ALTER TABLE orders ADD COLUMN refunded_at DATETIME NULL`,
        `ALTER TABLE orders ADD COLUMN refund_note VARCHAR(255) NULL`,
        `ALTER TABLE orders ADD COLUMN meal_plan_id INT UNSIGNED NULL`,
        `ALTER TABLE feedback ADD COLUMN order_id INT UNSIGNED NULL`,
        `ALTER TABLE feedback ADD UNIQUE KEY uq_feedback_order (order_id)`,
        `CREATE TABLE IF NOT EXISTS meal_plans (
          id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          customer_id INT UNSIGNED NOT NULL,
          weekdays VARCHAR(20) NOT NULL,
          quantity INT UNSIGNED NOT NULL DEFAULT 1,
          delivery_location_id INT UNSIGNED NOT NULL,
          address_detail VARCHAR(255) NOT NULL,
          payment_method ENUM('momo','cod') NOT NULL DEFAULT 'cod',
          notes VARCHAR(255) NULL,
          active TINYINT(1) NOT NULL DEFAULT 1,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          KEY idx_meal_plans_customer (customer_id),
          KEY idx_meal_plans_active (active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
        `CREATE TABLE IF NOT EXISTS meal_plan_runs (
          plan_id INT UNSIGNED NOT NULL,
          service_date DATE NOT NULL,
          order_id INT UNSIGNED NULL,
          note VARCHAR(255) NULL,
          created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (plan_id, service_date)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      ];
      for (const sql of statements) {
        try {
          await execute(sql);
        } catch {
          /* already applied */
        }
      }
    })().catch((err) => {
      ready = null;
      throw err;
    });
  }
  return ready;
}
