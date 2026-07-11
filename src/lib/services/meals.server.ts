import type { RowDataPacket } from "mysql2";
import { execute, queryOne, queryRows } from "../db.server";
import type { MealRecord } from "../types";

type MealRow = RowDataPacket & {
  id: number;
  slug: string;
  service_date: string;
  title: string;
  short_description: string;
  long_description: string;
  price: string | number;
  image_url: string;
  ingredients: string | string[];
  allergens: string | string[];
  is_popular: number;
  available: number;
  avg_rating: string | number | null;
  rating_count: number;
};

function parseJsonArray(value: string | string[]): string[] {
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function toDateOnly(value: string | Date): string {
  if (value instanceof Date) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  const raw = String(value);
  // ISO datetime from drivers → take calendar date in local interpretation via Date
  if (/^\d{4}-\d{2}-\d{2}T/.test(raw)) {
    return toDateOnly(new Date(raw));
  }
  return raw.slice(0, 10);
}

function dayMeta(serviceDate: string | Date): Pick<MealRecord, "day" | "dayLabel" | "dateLabel"> {
  const dateOnly = toDateOnly(serviceDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateOnly}T12:00:00`);
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);
  const weekday = target.toLocaleDateString("en-US", { weekday: "long" });
  const dateLabel = target.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  if (diff < 0) {
    return { day: "later", dayLabel: `Past · ${weekday}`, dateLabel };
  }
  if (diff === 0) return { day: "today", dayLabel: `Today · ${weekday}`, dateLabel };
  if (diff === 1) return { day: "tomorrow", dayLabel: `Tomorrow · ${weekday}`, dateLabel };
  return { day: "later", dayLabel: weekday, dateLabel };
}

function mapMeal(row: MealRow): MealRecord {
  const serviceDate = toDateOnly(row.service_date);
  const meta = dayMeta(serviceDate);
  const count = Number(row.rating_count ?? 0);
  const score = row.avg_rating != null ? Number(row.avg_rating) : undefined;
  return {
    id: row.id,
    slug: row.slug,
    serviceDate,
    title: row.title,
    shortDescription: row.short_description,
    longDescription: row.long_description,
    price: Number(row.price),
    imageUrl: row.image_url,
    ingredients: parseJsonArray(row.ingredients),
    allergens: parseJsonArray(row.allergens),
    isPopular: Boolean(row.is_popular),
    available: Boolean(row.available),
    ...meta,
    rating: count > 0 && score != null ? { score: Math.round(score * 10) / 10, count } : undefined,
  };
}

const MEAL_SELECT = `
  SELECT m.*,
    (SELECT AVG(f.rating) FROM feedback f WHERE f.meal_id = m.id) AS avg_rating,
    (SELECT COUNT(*) FROM feedback f WHERE f.meal_id = m.id) AS rating_count
  FROM meals m
`;

export async function listUpcomingMeals(limit = 7): Promise<MealRecord[]> {
  const rows = await queryRows<MealRow>(
    `${MEAL_SELECT}
     WHERE m.available = 1 AND m.service_date >= CURDATE()
     ORDER BY m.service_date ASC
     LIMIT :limit`,
    { limit },
  );
  // Extra guard against timezone drift showing yesterday
  const today = toDateOnly(new Date());
  return rows.map(mapMeal).filter((m) => m.serviceDate >= today);
}

export async function listAllMeals(): Promise<MealRecord[]> {
  const rows = await queryRows<MealRow>(
    `${MEAL_SELECT} ORDER BY m.service_date DESC LIMIT 60`,
  );
  return rows.map(mapMeal);
}

export async function getMealById(id: number): Promise<MealRecord | null> {
  const row = await queryOne<MealRow>(`${MEAL_SELECT} WHERE m.id = :id`, { id });
  return row ? mapMeal(row) : null;
}

export async function upsertMeal(input: {
  id?: number;
  slug: string;
  serviceDate: string;
  title: string;
  shortDescription: string;
  longDescription: string;
  price: number;
  imageUrl: string;
  ingredients: string[];
  allergens: string[];
  isPopular?: boolean;
  available?: boolean;
}) {
  if (input.id) {
    await execute(
      `UPDATE meals SET
        slug = :slug, service_date = :serviceDate, title = :title,
        short_description = :shortDescription, long_description = :longDescription,
        price = :price, image_url = :imageUrl,
        ingredients = CAST(:ingredients AS JSON), allergens = CAST(:allergens AS JSON),
        is_popular = :isPopular, available = :available
       WHERE id = :id`,
      {
        id: input.id,
        slug: input.slug,
        serviceDate: input.serviceDate,
        title: input.title,
        shortDescription: input.shortDescription,
        longDescription: input.longDescription,
        price: input.price,
        imageUrl: input.imageUrl,
        ingredients: JSON.stringify(input.ingredients),
        allergens: JSON.stringify(input.allergens),
        isPopular: input.isPopular ? 1 : 0,
        available: input.available === false ? 0 : 1,
      },
    );
    return getMealById(input.id);
  }

  const result = await execute(
    `INSERT INTO meals
      (slug, service_date, title, short_description, long_description, price, image_url, ingredients, allergens, is_popular, available)
     VALUES
      (:slug, :serviceDate, :title, :shortDescription, :longDescription, :price, :imageUrl,
       CAST(:ingredients AS JSON), CAST(:allergens AS JSON), :isPopular, :available)`,
    {
      slug: input.slug,
      serviceDate: input.serviceDate,
      title: input.title,
      shortDescription: input.shortDescription,
      longDescription: input.longDescription,
      price: input.price,
      imageUrl: input.imageUrl,
      ingredients: JSON.stringify(input.ingredients),
      allergens: JSON.stringify(input.allergens),
      isPopular: input.isPopular ? 1 : 0,
      available: input.available === false ? 0 : 1,
    },
  );
  return getMealById(result.insertId);
}
