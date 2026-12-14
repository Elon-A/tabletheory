import { mealClosedLabel, platesLeftLabel } from "@/lib/types";
import { Link } from "@tanstack/react-router";
import { BrandLockup } from "@/components/table-theory/brand-lockup";
import { SiteNav } from "@/components/table-theory/site-nav";
import { moneyLabel } from "@/lib/meal-adapter";
import { formatCutoffLabel } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { HomeBelowFold, type HomeLayoutProps } from "./home-shared";

/** Split editorial: plate column + type column; day strip under the fold. */
export function HomeLedger(props: HomeLayoutProps) {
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

      <main className="pt-20 md:pt-24">
        <section className="px-6 pb-16 md:pb-24">
          <div className="max-w-screen-xl mx-auto grid lg:grid-cols-2 gap-10 lg:gap-16 items-center min-h-[calc(100svh-7rem)]">
            <button
              type="button"
              onClick={() => onMealClick(active)}
              className="order-1 lg:order-none group relative w-full max-w-[520px] mx-auto lg:mx-0 focus:outline-none"
              aria-label={`View ${active.title}`}
            >
              <div className="aspect-square w-full overflow-hidden rounded-[2rem] bg-surface ring-1 ring-hairline shadow-plate animate-plate-in">
                <img
                  src={active.image}
                  alt={active.title}
                  width={1024}
                  height={1024}
                  className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]"
                />
              </div>
            </button>

            <div className="order-2 lg:order-none flex flex-col justify-center animate-fade-up lg:pl-4">
              <BrandLockup siteName={settings.siteName} link={false} size="lg" />
              <p className="mt-3 font-display text-base md:text-lg text-muted-foreground italic tracking-tight text-balance max-w-[28ch]">
                {t("home.brand_slogan")}
              </p>
              <p className="mt-5 text-[11px] font-medium uppercase tracking-[0.22em] text-muted-foreground">
                {t("home.service_eyebrow")}
              </p>
              <h1 className="mt-6 font-display text-3xl md:text-4xl xl:text-[2.75rem] font-medium tracking-tight text-balance leading-[1.08] max-w-[16ch]">
                {active.title}
              </h1>
              <p className="mt-3 text-sm text-muted-foreground">{active.dayLabel}</p>
              <p className="mt-8 font-display text-3xl font-medium tracking-tight">
                {moneyLabel(active.price, settings)}
              </p>
              <p className="mt-4 text-sm text-muted-foreground max-w-[36ch] leading-relaxed">
                {(t("home.order_cutoff_message") || "Order by {{time}} for today's plate").replace(
                  /\{\{\s*time\s*\}\}/gi,
                  formatCutoffLabel(settings.orderCutoffTime || "10:00"),
                )}
              </p>

              <div className="mt-10 flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:gap-3">
                {active.orderable !== false ? (
                  <button
                    type="button"
                    onClick={() => onOrder(active.id)}
                    className="px-4 py-2.5 sm:px-6 sm:py-3 bg-primary text-primary-foreground rounded-full text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity"
                  >
                    Reserve this plate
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
                  Ingredients
                </button>
                <Link
                  to="/menu"
                  className="px-4 py-2.5 sm:px-6 sm:py-3 rounded-full text-xs sm:text-sm font-medium text-muted-foreground hover:text-foreground transition-colors text-center"
                >
                  Full week
                </Link>
              </div>
            </div>
          </div>

          <div className="max-w-screen-xl mx-auto mt-6 md:mt-10">
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4">
              This week
            </p>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
              {meals.map((m, i) => {
                const selected = i === activeIdx;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onActiveChange(i)}
                    className={cn(
                      "shrink-0 w-[4.75rem] sm:w-[5.25rem] text-left transition-opacity",
                      selected ? "opacity-100" : "opacity-50 hover:opacity-80",
                    )}
                  >
                    <div
                      className={cn(
                        "aspect-square rounded-2xl overflow-hidden bg-surface ring-1 transition-shadow",
                        selected ? "ring-foreground/30 shadow-sm" : "ring-hairline",
                      )}
                    >
                      <img
                        src={m.image}
                        alt=""
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <p className="mt-2 text-[10px] uppercase tracking-wider text-muted-foreground truncate">
                      {m.dayLabel.split(" · ")[0]}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <HomeBelowFold t={t} settings={settings} onCatering={onCatering} />
      </main>
    </div>
  );
}
