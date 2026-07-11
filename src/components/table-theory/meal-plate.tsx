import type { Meal } from "@/lib/meals";

export function MealPlate({
  meal,
  active,
  onClick,
  priority,
}: {
  meal: Meal;
  active: boolean;
  onClick: () => void;
  priority?: boolean;
}) {
  return (
    <div
      className={`w-full max-w-[min(72vw,420px)] sm:max-w-[min(68vw,440px)] md:max-w-[480px] shrink-0 transition-all duration-700 ${
        active ? "opacity-100 scale-100" : "opacity-45 scale-[0.92]"
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        className="group block w-full cursor-pointer focus:outline-none"
        aria-label={`View ${meal.title}`}
      >
        <div className="aspect-square w-full rounded-full bg-surface ring-1 ring-hairline overflow-hidden shadow-plate animate-plate-in">
          <img
            src={meal.image}
            alt={meal.title}
            width={1024}
            height={1024}
            loading={priority ? "eager" : "lazy"}
            className="w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04] group-hover:rotate-1"
          />
        </div>
        <div className="mt-8 text-center animate-fade-up">
          <p className="text-sm text-muted-foreground">{meal.dateLabel}</p>
          <p className="text-lg font-medium mt-1">
            {meal.day === "today"
              ? `${meal.currency} ${meal.price.toLocaleString()}`
              : meal.title.split(" with ")[0]}
          </p>
        </div>
      </button>
    </div>
  );
}
