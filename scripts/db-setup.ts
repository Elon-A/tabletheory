/**
 * Seeds settings, staff, meals, promos, sample orders/feedback.
 * Run after schema: npm run db:setup
 */
import bcrypt from "bcryptjs";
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

function dateOffset(days: number) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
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

  const schema = readFileSync(resolve(root, "sql/schema.sql"), "utf8");
  await conn.query(schema);
  console.log("Schema applied.");

  const adminHash = await bcrypt.hash("admin123", 10);
  const staffHash = await bcrypt.hash("staff123", 10);

  await conn.query(
    `INSERT INTO staff_users (name, email, password_hash, role, active) VALUES
      (?, ?, ?, 'admin', 1),
      (?, ?, ?, 'staff', 1),
      (?, ?, ?, 'kitchen', 1)`,
    [
      "Admin",
      "admin@tabletheory.com",
      adminHash,
      "Grace Nabwire",
      "care@tabletheory.com",
      staffHash,
      "Peter Mugisha",
      "kitchen@tabletheory.com",
      staffHash,
    ],
  );

  const settings: [string, string][] = [
    ["currency_code", "UGX"],
    ["currency_symbol", "USh"],
    ["currency_decimals", "0"],
    ["timezone", "Africa/Kampala"],
    ["accepting_orders", "1"],
    ["merchant_code", "MTN: *165*3# • Code 247813"],
    ["kitchen_phone", "+256 700 000 000"],
    ["whatsapp_phone", "+256 700 000 000"],
    ["site_name", "Table Theory"],
  ];
  for (const [k, v] of settings) {
    await conn.query(
      `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [k, v],
    );
  }

  const meals = [
    {
      slug: "today",
      service_date: dateOffset(0),
      title: "Braised Short Rib with Parsnip Purée and Gremolata",
      short_description: "Slow-braised twelve hours in red wine and aromatics.",
      long_description:
        "Slow-braised for twelve hours in a reduction of red wine and aromatic herbs. Served over a velvet-smooth parsnip silk with lemon-zest gremolata for a bright, herbaceous finish.",
      price: 45000,
      image_url: "/assets/plate-today.jpg",
      ingredients: ["Prime Rib", "Parsnips", "Bone Broth", "Flat-leaf Parsley", "Garlic", "Lemon"],
      allergens: ["Dairy (Butter in purée)"],
      is_popular: 1,
    },
    {
      slug: "tomorrow",
      service_date: dateOffset(1),
      title: "Wild Mushroom Risotto with Black Truffle",
      short_description: "Carnaroli, slow-stirred in mushroom broth, finished with shaved truffle.",
      long_description:
        "Carnaroli rice slow-stirred in a smoked mushroom broth, folded with confit shimeji and porcini, finished with a generous shaving of black truffle and a thread of grass-fed butter.",
      price: 48000,
      image_url: "/assets/plate-tomorrow.jpg",
      ingredients: ["Carnaroli Rice", "Shimeji", "Porcini", "Black Truffle", "Parmigiano", "Shallot"],
      allergens: ["Dairy", "Sulphites"],
      is_popular: 0,
    },
    {
      slug: "day-3",
      service_date: dateOffset(2),
      title: "Pan-Seared Seabream with Charred Lemon and Herb Oil",
      short_description: "Line-caught seabream, golden skin, bright citrus, soft herb oil.",
      long_description:
        "Line-caught seabream pan-seared to a crisp, golden skin, finished over charred Amalfi lemon and a slow-infused parsley and dill oil. Served with new-season potatoes and seasonal greens.",
      price: 46000,
      image_url: "/assets/plate-thursday.jpg",
      ingredients: ["Seabream", "New Potatoes", "Lemon", "Parsley", "Dill", "Capers"],
      allergens: ["Fish"],
      is_popular: 0,
    },
    {
      slug: "day-4",
      service_date: dateOffset(3),
      title: "Miso-Glazed Aubergine with Sesame and Pickled Ginger",
      short_description: "Slow-roasted aubergine lacquered in white miso, finished with sesame.",
      long_description:
        "Aubergine slow-roasted then lacquered in a sweet white-miso glaze, finished with toasted sesame, pickled ginger, and a bowl of jasmine rice. A quiet, vegetable-forward end to the week.",
      price: 38000,
      image_url: "/assets/plate-friday.jpg",
      ingredients: ["Aubergine", "White Miso", "Sesame", "Ginger", "Jasmine Rice", "Spring Onion"],
      allergens: ["Soy", "Sesame"],
      is_popular: 0,
    },
  ];

  for (const m of meals) {
    await conn.query(
      `INSERT INTO meals
        (slug, service_date, title, short_description, long_description, price, image_url, ingredients, allergens, is_popular)
       VALUES (?, ?, ?, ?, ?, ?, ?, CAST(? AS JSON), CAST(? AS JSON), ?)`,
      [
        m.slug,
        m.service_date,
        m.title,
        m.short_description,
        m.long_description,
        m.price,
        m.image_url,
        JSON.stringify(m.ingredients),
        JSON.stringify(m.allergens),
        m.is_popular,
      ],
    );
  }

  await conn.query(
    `INSERT INTO promotions (code, discount_type, discount_value, uses, max_uses, active, expires_at) VALUES
      ('WELCOME10', 'percent', 10, 0, 100, 1, DATE_ADD(CURDATE(), INTERVAL 90 DAY)),
      ('FLAT5K', 'flat', 5000, 0, 50, 1, DATE_ADD(CURDATE(), INTERVAL 60 DAY))`,
  );

  await conn.query(
    `INSERT INTO customers (name, phone, email) VALUES
      ('Amina Nakato', '+256701234567', 'amina@example.com'),
      ('James Okello', '+256772998112', NULL),
      ('Sarah Mirembe', '+256700445889', NULL)`,
  );

  const [mealRows] = await conn.query<{ id: number; title: string; service_date: Date; price: string }[]>(
    `SELECT id, title, service_date, price FROM meals ORDER BY service_date ASC`,
  );
  const mealList = mealRows as unknown as {
    id: number;
    title: string;
    service_date: Date | string;
    price: string;
  }[];

  if (mealList.length >= 2) {
    const m0 = mealList[0];
    const m1 = mealList[1];
    const sd0 =
      typeof m0.service_date === "string"
        ? m0.service_date.slice(0, 10)
        : m0.service_date.toISOString().slice(0, 10);
    const sd1 =
      typeof m1.service_date === "string"
        ? m1.service_date.slice(0, 10)
        : m1.service_date.toISOString().slice(0, 10);

    await conn.query(
      `INSERT INTO orders
        (order_no, customer_id, customer_name, phone, address, meal_id, meal_title, service_date,
         quantity, unit_price, subtotal, discount_amount, total, currency_code, promo_code, payment_method, status)
       VALUES
        ('TT-SEED-001', 1, 'Amina Nakato', '+256701234567', '14 Acacia Avenue, Kololo', ?, ?, ?, 1, ?, ?, 0, ?, 'UGX', NULL, 'momo', 'confirmed'),
        ('TT-SEED-002', 2, 'James Okello', '+256772998112', 'Nakasero Hill Road, Block B', ?, ?, ?, 2, ?, ?, 5000, ?, 'UGX', 'FLAT5K', 'momo', 'pending')`,
      [
        m0.id,
        m0.title,
        sd0,
        m0.price,
        m0.price,
        m0.price,
        m1.id,
        m1.title,
        sd1,
        m1.price,
        Number(m1.price) * 2,
        Number(m1.price) * 2 - 5000,
      ],
    );

    await conn.query(
      `INSERT INTO feedback (meal_id, meal_title, rating, comment, customer_name) VALUES
        (?, ?, 5, 'Perfect braising — will order again.', 'Amina N.'),
        (?, ?, 4, 'Rich and earthy. Truffle could be bolder.', 'David K.')`,
      [m0.id, m0.title, m1.id, m1.title],
    );
  }

  await conn.end();
  console.log("Seed complete.");
  console.log("Admin: admin@tabletheory.com / admin123");
  console.log("Staff: care@tabletheory.com / staff123");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
