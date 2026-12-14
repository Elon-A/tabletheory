-- Table Theory — MySQL schema for database `tablet`
-- Run: npm run db:setup

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Drop all app tables (core + anything migrations may have added)
DROP TABLE IF EXISTS order_staff_notes;
DROP TABLE IF EXISTS customer_call_logs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS api_tokens;
DROP TABLE IF EXISTS cms_content;
DROP TABLE IF EXISTS feedback;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS catering_enquiries;
DROP TABLE IF EXISTS promotions;
DROP TABLE IF EXISTS meals;
DROP TABLE IF EXISTS delivery_locations;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS staff_users;
DROP TABLE IF EXISTS settings;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE settings (
  setting_key VARCHAR(64) PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE staff_users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'staff', 'kitchen') NOT NULL DEFAULT 'staff',
  active TINYINT(1) NOT NULL DEFAULT 1,
  last_active_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE customers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NULL,
  phone VARCHAR(32) NULL,
  email VARCHAR(160) NULL,
  notes TEXT NULL,
  password_hash VARCHAR(255) NULL,
  google_id VARCHAR(64) NULL,
  facebook_id VARCHAR(64) NULL,
  instagram_id VARCHAR(64) NULL,
  preferred_location_id INT UNSIGNED NULL,
  address_detail VARCHAR(255) NULL,
  force_prepaid TINYINT(1) NOT NULL DEFAULT 0,
  blocked TINYINT(1) NOT NULL DEFAULT 0,
  blocked_reason VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_customers_phone (phone),
  UNIQUE KEY uq_customers_google_id (google_id),
  UNIQUE KEY uq_customers_facebook_id (facebook_id),
  UNIQUE KEY uq_customers_instagram_id (instagram_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE password_reset_tokens (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE meals (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(64) NOT NULL UNIQUE,
  service_date DATE NOT NULL,
  title VARCHAR(255) NOT NULL,
  short_description VARCHAR(500) NOT NULL DEFAULT '',
  long_description TEXT NOT NULL,
  price DECIMAL(12, 2) NOT NULL,
  image_url VARCHAR(500) NOT NULL DEFAULT '',
  ingredients JSON NOT NULL,
  allergens JSON NOT NULL,
  is_popular TINYINT(1) NOT NULL DEFAULT 0,
  available TINYINT(1) NOT NULL DEFAULT 1,
  max_plates INT UNSIGNED NULL,
  deleted_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_meals_service_date (service_date),
  KEY idx_meals_deleted_at (deleted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE promotions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(40) NOT NULL UNIQUE,
  discount_type ENUM('percent', 'flat') NOT NULL,
  discount_value DECIMAL(12, 2) NOT NULL,
  uses INT UNSIGNED NOT NULL DEFAULT 0,
  max_uses INT UNSIGNED NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  starts_at DATE NULL,
  expires_at DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE delivery_locations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  delivery_fee DECIMAL(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE orders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_no VARCHAR(32) NOT NULL UNIQUE,
  customer_id INT UNSIGNED NULL,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(32) NOT NULL,
  customer_email VARCHAR(160) NULL,
  address VARCHAR(255) NOT NULL,
  delivery_location_id INT UNSIGNED NULL,
  address_detail VARCHAR(255) NULL,
  meal_id INT UNSIGNED NULL,
  meal_title VARCHAR(255) NOT NULL,
  service_date DATE NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 1,
  unit_price DECIMAL(12, 2) NOT NULL,
  subtotal DECIMAL(12, 2) NOT NULL,
  discount_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  delivery_fee DECIMAL(12, 2) NOT NULL DEFAULT 0,
  total DECIMAL(12, 2) NOT NULL,
  currency_code VARCHAR(8) NOT NULL DEFAULT 'UGX',
  promo_code VARCHAR(40) NULL,
  payment_method ENUM('momo', 'cod', 'card') NOT NULL,
  payment_received TINYINT(1) NOT NULL DEFAULT 0,
  payment_received_at DATETIME NULL,
  payment_received_by INT UNSIGNED NULL,
  stripe_session_id VARCHAR(255) NULL,
  refunded_at DATETIME NULL,
  refund_note VARCHAR(255) NULL,
  meal_plan_id INT UNSIGNED NULL,
  status ENUM('pending', 'confirmed', 'out_for_delivery', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
  notes TEXT NULL,
  claimed_by INT UNSIGNED NULL,
  claimed_at DATETIME NULL,
  placed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  CONSTRAINT fk_orders_meal FOREIGN KEY (meal_id) REFERENCES meals(id) ON DELETE SET NULL,
  CONSTRAINT fk_orders_location FOREIGN KEY (delivery_location_id) REFERENCES delivery_locations(id) ON DELETE SET NULL,
  KEY idx_orders_status (status),
  KEY idx_orders_placed_at (placed_at),
  KEY idx_orders_claimed_by (claimed_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE order_staff_notes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  staff_id INT UNSIGNED NULL,
  staff_name VARCHAR(120) NOT NULL,
  body TEXT NOT NULL,
  kind ENUM('note','call','claim','release') NOT NULL DEFAULT 'note',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_order_notes_order (order_id),
  KEY idx_order_notes_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE catering_enquiries (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  enquiry_no VARCHAR(32) NOT NULL UNIQUE,
  contact_name VARCHAR(120) NOT NULL,
  organisation VARCHAR(160) NULL,
  phone VARCHAR(32) NOT NULL,
  email VARCHAR(160) NULL,
  event_date DATE NOT NULL,
  event_location VARCHAR(255) NULL,
  guests INT UNSIGNED NOT NULL,
  notes TEXT NULL,
  staff_notes TEXT NULL,
  status ENUM('new', 'contacted', 'quoted', 'won', 'lost', 'closed') NOT NULL DEFAULT 'new',
  reminder_at DATETIME NULL,
  contacted_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_catering_status (status),
  KEY idx_catering_reminder (reminder_at),
  KEY idx_catering_event_date (event_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE feedback (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  meal_id INT UNSIGNED NULL,
  meal_title VARCHAR(255) NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  comment TEXT NOT NULL,
  customer_name VARCHAR(120) NOT NULL DEFAULT 'Guest',
  order_id INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_feedback_order (order_id),
  CONSTRAINT fk_feedback_meal FOREIGN KEY (meal_id) REFERENCES meals(id) ON DELETE SET NULL,
  CONSTRAINT chk_feedback_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE meal_plans (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE meal_plan_runs (
  plan_id INT UNSIGNED NOT NULL,
  service_date DATE NOT NULL,
  order_id INT UNSIGNED NULL,
  note VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (plan_id, service_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
