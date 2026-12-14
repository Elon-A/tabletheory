import { mealClosedLabel, platesLeftLabel } from "@/lib/types";
import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import { SiteNav } from "@/components/table-theory/site-nav";
import { MealCarousel } from "@/components/table-theory/meal-carousel";
import { moneyLabel } from "@/lib/meal-adapter";
import { formatCutoffLabel } from "@/lib/datetime";
import { HomeBelowFold, type HomeLayoutProps } from "./home-shared";

/** Centered carousel — meal title leads, brand quiet in nav. */
export function HomeOrbit(props: HomeLayoutProps) {
  const {
    t,
    settings,
    meals,
    activeIdx,
    active,
    onActiveChange,
    onMealClick,
    onOrder,
    onReserveNav,
    onCatering,
  } = props;

  return (
    <div id="top" className="min-h-screen bg-background text-foreground">
      <SiteNav onReserve={onReserveNav} />

      <main className="pt-24">
        <section className="px-6 pt-12 pb-20">
          <div className="max-w-screen-xl mx-auto flex flex-col items-center">
            <div className="text-center mb-14 animate-fade-up">
              <p className="font-display text-sm md:text-base text-muted-foreground italic tracking-tight mb-5">
                {t("home.brand_slogan")}
              </p>
              <p className="text-xs font-medium uppercase tracking-[0.25em] text-muted-foreground mb-4">
                {t("home.service_eyebrow")}
              </p>
              <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-medium tracking-tight text-balance leading-[1.05] max-w-[22ch] mx-auto transition-opacity duration-300">
                {active.title}
              </h1>
              <p className="mt-3 text-sm text-muted-foreground">{active.dayLabel}</p>
              {active.popular && (
                <div className="mt-6 inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-emerald-600/80" />
                  <Star className="size-3 fill-foreground stroke-none" />
                  Most Popular This Week
                  {active.rating ? ` · ${active.rating.score}/5` : ""}
                </div>
              )}
            </div>

            <div className="w-full max-w-screen-xl mx-auto relative">
              <MealCarousel
                meals={meals}
                activeIdx={activeIdx}
                onActiveChange={onActiveChange}
                onMealClick={onMealClick}
              />

              <p className="text-center text-[11px] text-muted-foreground mt-4 uppercase tracking-widest">
                Swipe or use arrows for meals through the week
              </p>
              <p className="text-center text-sm text-muted-foreground mt-3">
                {(t("home.order_cutoff_message") || "Order by {{time}} for today's plate").replace(
                  /\{\{\s*time\s*\}\}/gi,
                  formatCutoffLabel(settings.orderCutoffTime || "10:00"),
                )}
                {" · "}
                <Link to="/menu" className="underline underline-offset-4 hover:text-foreground">
                  This week’s menu
                </Link>
              </p>

              <div className="mt-10 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 sm:gap-3 w-full max-w-md sm:max-w-none mx-auto px-1">
                {active.orderable !== false ? (
                  <button
                    type="button"
                    onClick={() => onOrder(active.id)}
                    className="px-4 py-2.5 sm:px-6 sm:py-3 bg-primary text-primary-foreground rounded-full text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity"
                  >
                    Reserve {active.dayLabel.split(" · ").pop()} · {moneyLabel(active.price, settings)}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="px-4 py-2.5 sm:px-6 sm:py-3 rounded-full bg-muted text-muted-foreground text-xs sm:text-sm font-medium cursor-not-allowed"
                  >
                    {mealClosedLabel(active)}
                {platesLeftLabel(active) && (
                  <span className="self-center text-[11px] font-medium uppercase tracking-widest text-amber-700 dark:text-amber-300">
                    {platesLeftLabel(active)}
                  </span>
                )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onMealClick(active)}
                  className="px-4 py-2.5 sm:px-6 sm:py-3 rounded-full ring-1 ring-hairline text-xs sm:text-sm font-medium hover:ring-foreground/20 transition-all"
                >
                  View ingredients
                </button>
              </div>
            </div>
          </div>
        </section>

        <HomeBelowFold t={t} settings={settings} onCatering={onCatering} />
      </main>
    </div>
  );
}
