/**
 * Safe migrations for existing `tablet` databases (idempotent).
 * Run: npm run db:migrate
 */
import mysql from "mysql2/promise";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadEnv() {
  const envPath = resolve(root, ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadEnv();

async function tryQuery(conn: mysql.Connection, sql: string, label: string) {
  try {
    await conn.query(sql);
    console.log(`OK: ${label}`);
  } catch (e) {
    const err = e as { code?: string; message?: string };
    if (err.code === "ER_DUP_FIELDNAME" || err.code === "ER_TABLE_EXISTS_ERROR" || err.message?.includes("Duplicate")) {
      console.log(`skip: ${label}`);
      return;
    }
    // ENUM modify may fail differently — log and continue where safe
    if (err.message?.includes("Duplicate column") || err.message?.includes("already exists")) {
      console.log(`skip: ${label}`);
      return;
    }
    console.warn(`warn: ${label} — ${err.message}`);
  }
}

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "tablet",
    multipleStatements: true,
  });

  await tryQuery(
    conn,
    `ALTER TABLE staff_users MODIFY role ENUM('admin','manager','staff','kitchen','rider') NOT NULL DEFAULT 'staff'`,
    "staff_users.role + rider",
  );

  await tryQuery(conn, `ALTER TABLE customers ADD COLUMN notes TEXT NULL`, "customers.notes");
  await tryQuery(
    conn,
    `ALTER TABLE customers ADD COLUMN force_prepaid TINYINT(1) NOT NULL DEFAULT 0`,
    "customers.force_prepaid",
  );
  await tryQuery(
    conn,
    `ALTER TABLE customers ADD COLUMN blocked TINYINT(1) NOT NULL DEFAULT 0`,
    "customers.blocked",
  );
  await tryQuery(
    conn,
    `ALTER TABLE customers ADD COLUMN blocked_reason VARCHAR(255) NULL`,
    "customers.blocked_reason",
  );
  await tryQuery(
    conn,
    `ALTER TABLE customers ADD COLUMN password_hash VARCHAR(255) NULL`,
    "customers.password_hash",
  );
  await tryQuery(
    conn,
    `ALTER TABLE customers ADD COLUMN preferred_location_id INT UNSIGNED NULL`,
    "customers.preferred_location_id",
  );
  await tryQuery(
    conn,
    `ALTER TABLE customers ADD COLUMN address_detail VARCHAR(255) NULL`,
    "customers.address_detail",
  );
  await tryQuery(
    conn,
    `ALTER TABLE customers ADD COLUMN google_id VARCHAR(64) NULL`,
    "customers.google_id",
  );
  await tryQuery(
    conn,
    `ALTER TABLE customers MODIFY phone VARCHAR(32) NULL`,
    "customers.phone nullable",
  );
  await tryQuery(
    conn,
    `CREATE UNIQUE INDEX uq_customers_google_id ON customers (google_id)`,
    "customers.uq_google_id",
  );
  await tryQuery(
    conn,
    `ALTER TABLE customers ADD COLUMN facebook_id VARCHAR(64) NULL`,
    "customers.facebook_id",
  );
  await tryQuery(
    conn,
    `ALTER TABLE customers ADD COLUMN instagram_id VARCHAR(64) NULL`,
    "customers.instagram_id",
  );
  await tryQuery(
    conn,
    `CREATE UNIQUE INDEX uq_customers_facebook_id ON customers (facebook_id)`,
    "customers.uq_facebook_id",
  );
  await tryQuery(
    conn,
    `CREATE UNIQUE INDEX uq_customers_instagram_id ON customers (instagram_id)`,
    "customers.uq_instagram_id",
  );

  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN call_confirmed TINYINT(1) NOT NULL DEFAULT 0`,
    "orders.call_confirmed",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN call_confirmed_at DATETIME NULL`,
    "orders.call_confirmed_at",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN call_confirmed_by INT UNSIGNED NULL`,
    "orders.call_confirmed_by",
  );
  await tryQuery(conn, `ALTER TABLE orders ADD COLUMN call_notes TEXT NULL`, "orders.call_notes");

  await tryQuery(
    conn,
    `CREATE TABLE IF NOT EXISTS customer_call_logs (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      customer_id INT UNSIGNED NOT NULL,
      order_id INT UNSIGNED NULL,
      staff_id INT UNSIGNED NULL,
      staff_name VARCHAR(120) NULL,
      notes TEXT NOT NULL,
      outcome ENUM('reached','no_answer','confirmed','issue') NOT NULL DEFAULT 'confirmed',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      KEY idx_call_customer (customer_id),
      KEY idx_call_order (order_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    "customer_call_logs",
  );

  await tryQuery(
    conn,
    `CREATE TABLE IF NOT EXISTS notifications (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      channel ENUM('whatsapp','email') NOT NULL,
      recipient VARCHAR(255) NOT NULL,
      subject VARCHAR(255) NULL,
      body TEXT NOT NULL,
      related_order_no VARCHAR(32) NULL,
      status ENUM('queued','sent','failed','skipped') NOT NULL DEFAULT 'queued',
      error_message TEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      sent_at DATETIME NULL,
      KEY idx_notif_status (status),
      KEY idx_notif_order (related_order_no)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    "notifications",
  );

  await tryQuery(
    conn,
    `ALTER TABLE catering_enquiries ADD COLUMN email VARCHAR(160) NULL`,
    "catering_enquiries.email",
  );

  await tryQuery(
    conn,
    `ALTER TABLE orders MODIFY payment_method ENUM('momo','cod','card') NOT NULL`,
    "orders.payment_method + card",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN payment_received TINYINT(1) NOT NULL DEFAULT 0`,
    "orders.payment_received",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN payment_received_at DATETIME NULL`,
    "orders.payment_received_at",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN payment_received_by INT UNSIGNED NULL`,
    "orders.payment_received_by",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN delivery_location_id INT UNSIGNED NULL`,
    "orders.delivery_location_id",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN address_detail VARCHAR(255) NULL`,
    "orders.address_detail",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN stripe_session_id VARCHAR(255) NULL`,
    "orders.stripe_session_id",
  );

  await tryQuery(
    conn,
    `CREATE TABLE IF NOT EXISTS delivery_locations (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      active TINYINT(1) NOT NULL DEFAULT 1,
      sort_order INT NOT NULL DEFAULT 0,
      delivery_fee DECIMAL(12, 2) NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    "delivery_locations",
  );

  const defaults: [string, string][] = [
    ["timezone", "Africa/Kampala"],
    ["order_cutoff_time", "10:00"],
    ["instagram_url", "https://www.instagram.com/"],
    ["notify_whatsapp_enabled", "0"],
    ["notify_email_enabled", "0"],
    ["notify_on_new_order", "1"],
    ["notify_customer_whatsapp", "1"],
    ["notify_team_whatsapp", "1"],
    ["notify_team_email", "1"],
    ["whatsapp_mode", "webhook"],
    ["whatsapp_webhook_url", ""],
    ["whatsapp_api_token", ""],
    ["email_mode", "webhook"],
    ["email_webhook_url", ""],
    ["email_from", "orders@tabletheory.ug"],
    ["team_notify_email", ""],
    ["team_notify_whatsapp", ""],
    ["whatsapp_template_customer", "Hi {{name}}, your Table Theory order {{orderNo}} is received. Total: {{total}}. We will confirm delivery shortly."],
    ["whatsapp_template_team", "New order {{orderNo}} — {{name}} ({{phone}}) · {{payment}} · {{total}} · {{meal}}"],
    ["email_template_subject", "New Table Theory order {{orderNo}}"],
    ["email_template_body", "New order {{orderNo}}\nCustomer: {{name}}\nPhone: {{phone}}\nPayment: {{payment}}\nTotal: {{total}}\nMeal: {{meal}}\nAddress: {{address}}"],
    ["require_call_for_cod_new", "1"],
    ["cod_max_quantity", "1"],
    ["flutterwave_enabled", "0"],
    ["flutterwave_public_key", ""],
    ["flutterwave_secret_key", ""],
    ["online_payment_provider", "none"],
    ["pesapal_enabled", "0"],
    ["pesapal_consumer_key", ""],
    ["pesapal_consumer_secret", ""],
    ["pesapal_environment", "sandbox"],
    ["pesapal_ipn_id", ""],
  ];

  for (const [k, v] of defaults) {
    await conn.query(
      `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_key = setting_key`,
      [k, v],
    );
  }
  console.log("OK: notification settings defaults");

  const seedLocations = ["Kololo", "Nakasero", "Bugolobi", "Ntinda", "Kampala CBD"];
  for (const [i, locName] of seedLocations.entries()) {
    await conn.query(
      `INSERT INTO delivery_locations (name, active, sort_order)
       SELECT ?, 1, ?
       WHERE NOT EXISTS (SELECT 1 FROM delivery_locations WHERE name = ?)`,
      [locName, i + 1, locName],
    );
  }
  console.log("OK: delivery location seeds");

  // Carry over Stripe "enabled" to Flutterwave after the provider switch
  await tryQuery(
    conn,
    `UPDATE settings flw
     INNER JOIN settings stripe ON stripe.setting_key = 'stripe_enabled'
     SET flw.setting_value = '1'
     WHERE flw.setting_key = 'flutterwave_enabled'
       AND flw.setting_value = '0'
       AND stripe.setting_value = '1'`,
    "flutterwave_enabled from stripe_enabled",
  );

  // If Flutterwave was already enabled, select it as the online provider
  await tryQuery(
    conn,
    `UPDATE settings provider
     INNER JOIN settings flw ON flw.setting_key = 'flutterwave_enabled'
     SET provider.setting_value = 'flutterwave'
     WHERE provider.setting_key = 'online_payment_provider'
       AND (provider.setting_value = '' OR provider.setting_value = 'none')
       AND flw.setting_value = '1'`,
    "online_payment_provider from flutterwave_enabled",
  );

  // If every meal is in the past, roll the latest 7 forward from today
  const [upcomingRows] = await conn.query(
    `SELECT COUNT(*) AS c FROM meals WHERE service_date >= CURDATE()`,
  );
  const upcomingCount = Number((upcomingRows as Array<{ c: number }>)[0]?.c ?? 0);
  if (upcomingCount === 0) {
    const [pastMeals] = await conn.query(
      `SELECT id FROM meals ORDER BY service_date DESC LIMIT 7`,
    );
    const ids = [...(pastMeals as Array<{ id: number }>)].reverse();
    for (let i = 0; i < ids.length; i++) {
      await conn.query(
        `UPDATE meals SET service_date = DATE_ADD(CURDATE(), INTERVAL ? DAY) WHERE id = ?`,
        [i, ids[i]!.id],
      );
    }
    console.log(`OK: rolled ${ids.length} meal(s) forward from today`);
  } else {
    console.log("OK: upcoming meals already present");
  }

  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN rider_id INT UNSIGNED NULL`,
    "orders.rider_id",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN rider_assigned_at DATETIME NULL`,
    "orders.rider_assigned_at",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN rider_picked_up_at DATETIME NULL`,
    "orders.rider_picked_up_at",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN delivered_at DATETIME NULL`,
    "orders.delivered_at",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN rider_lat DECIMAL(10,7) NULL`,
    "orders.rider_lat",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN rider_lng DECIMAL(10,7) NULL`,
    "orders.rider_lng",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN rider_location_at DATETIME NULL`,
    "orders.rider_location_at",
  );
  await tryQuery(
    conn,
    `ALTER TABLE delivery_locations ADD COLUMN lat DECIMAL(10,7) NULL`,
    "delivery_locations.lat",
  );
  await tryQuery(
    conn,
    `ALTER TABLE delivery_locations ADD COLUMN lng DECIMAL(10,7) NULL`,
    "delivery_locations.lng",
  );
  await tryQuery(
    conn,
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
    "api_tokens",
  );

  await tryQuery(
    conn,
    `ALTER TABLE catering_enquiries
      MODIFY status ENUM('new','contacted','quoted','won','lost','closed') NOT NULL DEFAULT 'new'`,
    "catering_enquiries.status + won/lost",
  );
  await tryQuery(
    conn,
    `ALTER TABLE catering_enquiries ADD COLUMN event_location VARCHAR(255) NULL`,
    "catering_enquiries.event_location",
  );
  await tryQuery(
    conn,
    `ALTER TABLE catering_enquiries ADD COLUMN staff_notes TEXT NULL`,
    "catering_enquiries.staff_notes",
  );
  await tryQuery(
    conn,
    `ALTER TABLE catering_enquiries ADD COLUMN reminder_at DATETIME NULL`,
    "catering_enquiries.reminder_at",
  );
  await tryQuery(
    conn,
    `ALTER TABLE catering_enquiries ADD COLUMN contacted_at DATETIME NULL`,
    "catering_enquiries.contacted_at",
  );
  await tryQuery(
    conn,
    `CREATE INDEX idx_catering_status ON catering_enquiries (status)`,
    "catering_enquiries.idx_status",
  );
  await tryQuery(
    conn,
    `CREATE INDEX idx_catering_reminder ON catering_enquiries (reminder_at)`,
    "catering_enquiries.idx_reminder",
  );

  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN claimed_by INT UNSIGNED NULL`,
    "orders.claimed_by",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN claimed_at DATETIME NULL`,
    "orders.claimed_at",
  );
  await tryQuery(
    conn,
    `CREATE INDEX idx_orders_claimed_by ON orders (claimed_by)`,
    "orders.idx_claimed_by",
  );
  await tryQuery(
    conn,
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
    "order_staff_notes",
  );

  await tryQuery(
    conn,
    `CREATE TABLE IF NOT EXISTS cms_content (
      content_key VARCHAR(120) NOT NULL PRIMARY KEY,
      page_group VARCHAR(64) NOT NULL,
      label VARCHAR(255) NOT NULL,
      body MEDIUMTEXT NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      KEY idx_cms_group (page_group)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    "cms_content",
  );

  await conn.query(
    `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_key = setting_key`,
    ["instagram_url", "https://www.instagram.com/"],
  );
  console.log("OK: instagram_url default");

  await conn.query(
    `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_key = setting_key`,
    ["order_cutoff_time", "10:00"],
  );
  console.log("OK: order_cutoff_time default");

  await conn.query(
    `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_key = setting_key`,
    ["favicon_url", ""],
  );
  console.log("OK: favicon_url default");

  await conn.query(
    `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_key = setting_key`,
    ["display_font", "instrument-sans"],
  );
  await conn.query(
    `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_key = setting_key`,
    ["body_font", "inter"],
  );
  console.log("OK: brand font defaults");

  const themeDefaults: [string, string][] = [
    ["storefront_layout", "orbit"],
    ["theme_background", "#F9F7F2"],
    ["theme_foreground", "#2A2722"],
    ["theme_primary", "#2A2722"],
    ["theme_surface", "#F1EEE7"],
    ["theme_accent", "#E8E4DB"],
  ];
  for (const [k, v] of themeDefaults) {
    await conn.query(
      `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_key = setting_key`,
      [k, v],
    );
  }
  console.log("OK: storefront theme defaults");

  await conn.query(
    `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_key = setting_key`,
    ["sender_api_token", ""],
  );
  console.log("OK: sender_api_token default");

  await tryQuery(
    conn,
    `CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      audience ENUM('customer','staff') NOT NULL,
      subject_id INT UNSIGNED NOT NULL,
      contact VARCHAR(160) NOT NULL,
      channel ENUM('email','whatsapp') NOT NULL DEFAULT 'email',
      token_hash CHAR(64) NOT NULL,
      expires_at DATETIME NOT NULL,
      used_at DATETIME NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY uq_reset_token_hash (token_hash),
      KEY idx_reset_subject (audience, subject_id),
      KEY idx_reset_expires (expires_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    "password_reset_tokens",
  );
  await tryQuery(
    conn,
    `ALTER TABLE password_reset_tokens
     ADD COLUMN channel ENUM('email','whatsapp') NOT NULL DEFAULT 'email'`,
    "password_reset_tokens.channel",
  );
  await tryQuery(
    conn,
    `ALTER TABLE password_reset_tokens
     CHANGE COLUMN email contact VARCHAR(160) NOT NULL`,
    "password_reset_tokens.contact",
  );

  await tryQuery(
    conn,
    `ALTER TABLE meals ADD COLUMN deleted_at DATETIME NULL`,
    "meals.deleted_at",
  );
  await tryQuery(
    conn,
    `ALTER TABLE delivery_locations ADD COLUMN delivery_fee DECIMAL(12, 2) NOT NULL DEFAULT 0`,
    "delivery_locations.delivery_fee",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN delivery_fee DECIMAL(12, 2) NOT NULL DEFAULT 0`,
    "orders.delivery_fee",
  );
  await tryQuery(
    conn,
    `ALTER TABLE orders ADD COLUMN customer_email VARCHAR(160) NULL`,
    "orders.customer_email",
  );
  // Plate limits, refunds, order ratings, weekly plans
  for (const [sql, label] of [
    [`ALTER TABLE meals ADD COLUMN max_plates INT UNSIGNED NULL`, "meals.max_plates"],
    [`ALTER TABLE orders ADD COLUMN refunded_at DATETIME NULL`, "orders.refunded_at"],
    [`ALTER TABLE orders ADD COLUMN refund_note VARCHAR(255) NULL`, "orders.refund_note"],
    [`ALTER TABLE orders ADD COLUMN meal_plan_id INT UNSIGNED NULL`, "orders.meal_plan_id"],
    [`ALTER TABLE feedback ADD COLUMN order_id INT UNSIGNED NULL`, "feedback.order_id"],
    [`ALTER TABLE feedback ADD UNIQUE KEY uq_feedback_order (order_id)`, "feedback.uq_feedback_order"],
    [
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
      "meal_plans",
    ],
    [
      `CREATE TABLE IF NOT EXISTS meal_plan_runs (
        plan_id INT UNSIGNED NOT NULL,
        service_date DATE NOT NULL,
        order_id INT UNSIGNED NULL,
        note VARCHAR(255) NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (plan_id, service_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      "meal_plan_runs",
    ],
  ] as const) {
    await tryQuery(conn, sql, label);
  }

  // Prefer .ug defaults when still on the old seeded .com addresses
  await tryQuery(
    conn,
    `UPDATE settings SET setting_value = 'orders@tabletheory.ug'
     WHERE setting_key = 'email_from' AND setting_value = 'orders@tabletheory.com'`,
    "email_from → tabletheory.ug",
  );
  await tryQuery(
    conn,
    `UPDATE staff_users SET email = REPLACE(email, '@tabletheory.com', '@tabletheory.ug')
     WHERE email LIKE '%@tabletheory.com'`,
    "staff emails → tabletheory.ug",
  );

  await conn.end();
  console.log("Migration complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
