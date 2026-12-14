import type { Meal } from "./meals";
import type { AppSettings, MealRecord } from "./types";
import { formatMoney } from "./types";

/** Adapt DB meal + settings into the existing UI Meal shape. */
export function toUiMeal(
  meal: MealRecord & { orderable?: boolean },
  settings: AppSettings,
): Meal {
  return {
    id: String(meal.id),
    day: meal.day,
    dayLabel: meal.dayLabel,
    dateLabel: meal.dateLabel,
    serviceDate: meal.serviceDate,
    orderable: meal.orderable !== false,
    platesLeft: meal.platesLeft ?? null,
    title: meal.title,
    shortDescription: meal.shortDescription,
    longDescription: meal.longDescription,
    price: meal.price,
    currency: settings.currencyCode,
    image: meal.imageUrl || "/assets/plate-today.jpg",
    ingredients: meal.ingredients,
    allergens: meal.allergens,
    popular: meal.isPopular,
    rating: meal.rating,
  };
}

export function moneyLabel(amount: number, settings: AppSettings) {
  return formatMoney(amount, settings);
}
