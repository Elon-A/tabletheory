import type { RowDataPacket } from "mysql2";
import {
  dayMetaForTimezone,
  endOfWeekSunday,
  isTodayOrderCutoffPassed,
  normalizeServiceDate,
  startOfWeekMonday,
  todayInTimezone,
} from "../datetime";
import { execute, queryOne, queryRows } from "../db.server";
import type { MealRecord } from "../types";
import { getAppSettings } from "./settings.server";
import { ensureFeatureSchema } from "./feature-schema.server";

export type PublicMealRecord = MealRecord & { orderable: boolean };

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
  max_plates?: number | null;
  plates_sold?: string | number | null;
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

function mapMeal(row: MealRow, timeZone: string): MealRecord {
  const serviceDate = normalizeServiceDate(row.service_date);
  const meta = dayMetaForTimezone(serviceDate, timeZone);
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
    maxPlates: row.max_plates == null ? null : Number(row.max_plates),
    platesLeft:
      row.max_plates == null
        ? null
        : Math.max(0, Number(row.max_plates) - Number(row.plates_sold ?? 0)),
    ...meta,
    rating: count > 0 && score != null ? { score: Math.round(score * 10) / 10, count } : undefined,
  };
}

const MEAL_SELECT = `
  SELECT m.*,
    (SELECT AVG(f.rating) FROM feedback f WHERE f.meal_id = m.id) AS avg_rating,
    (SELECT COUNT(*) FROM feedback f WHERE f.meal_id = m.id) AS rating_count,
    (SELECT COALESCE(SUM(o.quantity), 0) FROM orders o
      WHERE o.meal_id = m.id AND o.status <> 'cancelled') AS plates_sold
  FROM meals m
`;

export async function listUpcomingMeals(limit = 7): Promise<PublicMealRecord[]> {
  await ensureFeatureSchema();
  const settings = await getAppSettings();
  const today = todayInTimezone(settings.timezone);
  const rows = await queryRows<MealRow>(
    `${MEAL_SELECT}
     WHERE m.available = 1 AND m.deleted_at IS NULL AND m.service_date >= :today
     ORDER BY m.service_date ASC
     LIMIT :limit`,
    { today, limit },
  );
  return rows
    .map((row) => mapMeal(row, settings.timezone))
    .filter((m) => m.serviceDate >= today)
    .slice(0, limit)
    .map((m) => ({
      ...m,
      orderable:
        m.platesLeft !== 0 &&
        !isTodayOrderCutoffPassed(m.serviceDate, settings.orderCutoffTime, settings.timezone),
    }));
}

/** All plates for the current Mon–Sun week (past + upcoming), for the public archive. */
export async function listThisWeekMeals(): Promise<PublicMealRecord[]> {
  await ensureFeatureSchema();
  const settings = await getAppSettings();
  const weekStart = startOfWeekMonday(settings.timezone);
  const weekEnd = endOfWeekSunday(settings.timezone);
  const today = todayInTimezone(settings.timezone);
  const rows = await queryRows<MealRow>(
    `${MEAL_SELECT}
     WHERE m.available = 1
       AND m.deleted_at IS NULL
       AND m.service_date >= :weekStart
       AND m.service_date <= :weekEnd
     ORDER BY m.service_date ASC`,
    { weekStart, weekEnd },
  );
  return rows.map((row) => {
    const m = mapMeal(row, settings.timezone);
    const past = m.serviceDate < today;
    const cutoff = isTodayOrderCutoffPassed(
      m.serviceDate,
      settings.orderCutoffTime,
      settings.timezone,
    );
    return { ...m, orderable: !past && !cutoff && m.platesLeft !== 0 };
  });
}

export async function listAllMeals(): Promise<MealRecord[]> {
  await ensureFeatureSchema();
  const settings = await getAppSettings();
  const rows = await queryRows<MealRow>(
    `${MEAL_SELECT}
     WHERE m.deleted_at IS NULL
     ORDER BY m.service_date DESC
     LIMIT 60`,
  );
  return rows.map((row) => mapMeal(row, settings.timezone));
}

export async function getMealById(id: number): Promise<MealRecord | null> {
  await ensureFeatureSchema();
  const settings = await getAppSettings();
  const row = await queryOne<MealRow>(
    `${MEAL_SELECT} WHERE m.id = :id AND m.deleted_at IS NULL`,
    { id },
  );
  return row ? mapMeal(row, settings.timezone) : null;
}

export async function softDeleteMeal(id: number) {
  const meal = await getMealById(id);
  if (!meal) throw new Error("Meal not found.");
  await execute(`UPDATE meals SET deleted_at = NOW(), available = 0 WHERE id = :id`, {
    id,
  });
  return { ok: true };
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
  /** null/undefined = unlimited */
  maxPlates?: number | null;
}) {
  await ensureFeatureSchema();
  const maxPlates =
    input.maxPlates == null || !Number.isFinite(input.maxPlates) || input.maxPlates <= 0
      ? null
      : Math.floor(input.maxPlates);
  if (input.id) {
    await execute(
      `UPDATE meals SET
        slug = :slug, service_date = :serviceDate, title = :title,
        short_description = :shortDescription, long_description = :longDescription,
        price = :price, image_url = :imageUrl,
        ingredients = CAST(:ingredients AS JSON), allergens = CAST(:allergens AS JSON),
        is_popular = :isPopular, available = :available, max_plates = :maxPlates
       WHERE id = :id`,
      {
        id: input.id,
        maxPlates,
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
      (slug, service_date, title, short_description, long_description, price, image_url, ingredients, allergens, is_popular, available, max_plates)
     VALUES
      (:slug, :serviceDate, :title, :shortDescription, :longDescription, :price, :imageUrl,
       CAST(:ingredients AS JSON), CAST(:allergens AS JSON), :isPopular, :available, :maxPlates)`,
    {
      maxPlates,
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
