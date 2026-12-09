import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { Meal } from "@/lib/meals";
import { Star, X } from "lucide-react";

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
      <DialogContent
        className="max-w-3xl w-[min(100%,48rem)] max-h-[min(92dvh,900px)] p-0 overflow-hidden bg-card border-hairline gap-0 sm:rounded-xl [&>button]:hidden"
      >
        {/* Always-visible close bar on small screens (solid strip, top-left X) */}
        <div className="md:hidden sticky top-0 z-30 flex items-center gap-2 px-2 py-1.5 border-b border-hairline bg-card">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close"
            className="size-11 shrink-0 rounded-full bg-foreground text-background flex items-center justify-center"
          >
            <X className="size-5" strokeWidth={2.5} />
          </button>
          <p className="text-xs font-medium text-muted-foreground truncate pr-2">Close</p>
        </div>

        {/* Desktop floating close over the plate image */}
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Close"
          className="hidden md:flex absolute left-3 top-3 z-20 size-10 rounded-full bg-card text-foreground shadow-md ring-1 ring-hairline items-center justify-center hover:bg-background transition-colors"
        >
          <X className="size-5" />
        </button>

        <div className="flex max-h-[min(calc(92dvh-3.25rem),900px)] md:max-h-[min(92dvh,900px)] flex-col md:grid md:grid-cols-2 md:items-stretch">
          <div className="aspect-[4/3] max-h-[32svh] shrink-0 bg-surface md:aspect-auto md:max-h-none md:min-h-full relative">
            <img
              src={meal.image}
              alt={meal.title}
              width={1024}
              height={1024}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex min-h-0 flex-1 flex-col md:max-h-[min(92dvh,900px)]">
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-8 md:p-10 pb-4">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground mb-3 pr-12">
                {meal.dayLabel} • {meal.dateLabel}
              </p>
              <DialogTitle className="font-display text-xl sm:text-2xl font-medium tracking-tight text-balance leading-snug">
                {meal.title}
              </DialogTitle>
              <DialogDescription className="mt-3 sm:mt-4 text-muted-foreground leading-relaxed text-pretty text-sm">
                {meal.longDescription}
              </DialogDescription>

              <div className="mt-5 sm:mt-6 space-y-3">
                <div className="flex gap-3 sm:gap-4 pb-3 border-b border-hairline">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground w-20 sm:w-24 shrink-0 pt-0.5">
                    Ingredients
                  </span>
                  <span className="text-sm text-foreground/80">{meal.ingredients.join(", ")}</span>
                </div>
                <div className="flex gap-3 sm:gap-4 pb-3 border-b border-hairline">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground w-20 sm:w-24 shrink-0 pt-0.5">
                    Allergens
                  </span>
                  <span className="text-sm text-foreground/80">{meal.allergens.join(", ")}</span>
                </div>
                {meal.rating && (
                  <div className="flex gap-3 sm:gap-4 pt-1">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground w-20 sm:w-24 shrink-0 pt-0.5">
                      Rating
                    </span>
                    <span className="text-sm text-foreground/80 inline-flex items-center gap-1.5">
                      <Star className="size-3.5 fill-foreground stroke-none" />
                      {meal.rating.score} · {meal.rating.count} guests
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0 border-t border-hairline bg-card p-4 sm:p-6 md:px-10 md:pb-8 md:pt-5 flex items-center justify-between gap-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <div className="shrink-0">
                <p className="text-[11px] uppercase tracking-widest text-muted-foreground">Plate</p>
                <p className="font-display text-xl sm:text-2xl font-medium whitespace-nowrap">
                  {meal.currency} {meal.price.toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onReserve(meal)}
                className="shrink-0 px-4 sm:px-6 py-2.5 sm:py-3 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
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
