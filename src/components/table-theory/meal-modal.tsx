import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { Meal } from "@/lib/meals";
import { Star } from "lucide-react";

export function MealModal({
  meal,
  open,
  onOpenChange,
  onReserve,
}: {
  meal: Meal | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onReserve: (meal: Meal) => void;
}) {
  if (!meal) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden bg-card border-hairline">
        <div className="grid md:grid-cols-2">
          <div className="aspect-square bg-surface">
            <img
              src={meal.image}
              alt={meal.title}
              width={1024}
              height={1024}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-8 md:p-10 flex flex-col">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground mb-3">
              {meal.dayLabel} • {meal.dateLabel}
            </p>
            <DialogTitle className="font-display text-2xl font-medium tracking-tight text-balance leading-snug">
              {meal.title}
            </DialogTitle>
            <DialogDescription className="mt-4 text-muted-foreground leading-relaxed text-pretty">
              {meal.longDescription}
            </DialogDescription>

            <div className="mt-6 space-y-3">
              <div className="flex gap-4 pb-3 border-b border-hairline">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground w-24 shrink-0 pt-0.5">
                  Ingredients
                </span>
                <span className="text-sm text-foreground/80">{meal.ingredients.join(", ")}</span>
              </div>
              <div className="flex gap-4 pb-3 border-b border-hairline">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground w-24 shrink-0 pt-0.5">
                  Allergens
                </span>
                <span className="text-sm text-foreground/80">{meal.allergens.join(", ")}</span>
              </div>
              {meal.rating && (
                <div className="flex gap-4 pt-1">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground w-24 shrink-0 pt-0.5">
                    Rating
                  </span>
                  <span className="text-sm text-foreground/80 inline-flex items-center gap-1.5">
                    <Star className="size-3.5 fill-foreground stroke-none" />
                    {meal.rating.score} · {meal.rating.count} guests
                  </span>
                </div>
              )}
            </div>

            <div className="mt-auto pt-8 flex items-end justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-muted-foreground">Plate</p>
                <p className="font-display text-2xl font-medium">
                  {meal.currency} {meal.price.toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => onReserve(meal)}
                className="px-6 py-3 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Reserve this plate
              </button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
