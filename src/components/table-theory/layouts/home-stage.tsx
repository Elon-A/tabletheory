import { mealClosedLabel, platesLeftLabel } from "@/lib/types";
import { Link } from "@tanstack/react-router";
import { moneyLabel } from "@/lib/meal-adapter";
import { formatCutoffLabel } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import { BrandLockup } from "@/components/table-theory/brand-lockup";
import { ThemeToggle } from "@/components/table-theory/theme-toggle";
import { HomeBelowFold, type HomeLayoutProps } from "./home-shared";
import { useEffect, useState } from "react";
import { getCurrentCustomer } from "@/lib/api/backend.functions";

/** Full-bleed plate hero; brand + CTA in a restrained lower band. */
export function HomeStage(props: HomeLayoutProps) {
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

  const [accountLabel, setAccountLabel] = useState("Account");
  useEffect(() => {
    getCurrentCustomer()
      .then((c) => {
        if (c?.name) setAccountLabel(c.name.split(" ")[0] || "Account");
        else setAccountLabel("Account");
      })
      .catch(() => setAccountLabel("Account"));
  }, []);

  return (
    <div id="top" className="min-h-screen bg-background text-foreground">
      <section className="relative min-h-[100svh] flex flex-col">
        <div className="absolute inset-0">
          <img
            key={active.id}
            src={active.image}
            alt=""
            className="h-full w-full object-cover animate-plate-in"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/35"
          />
        </div>

        <header className="relative z-10 px-6 pt-6 md:pt-8">
          <div className="max-w-screen-xl mx-auto flex items-center justify-between gap-4">
            <BrandLockup siteName={settings.siteName} size="md" inverted />
            <div className="flex items-center gap-3 md:gap-4">
              <nav className="hidden md:flex gap-6 text-sm font-medium text-white/75">
                <Link to="/catering" className="hover:text-white transition-colors">
                  Catering
                </Link>
                <Link to="/menu" className="hover:text-white transition-colors">
                  This week
                </Link>
                <Link to="/" hash="contact" className="hover:text-white transition-colors">
                  Contact
                </Link>
              </nav>
              <Link
                to="/account"
                aria-label={accountLabel}
                className="text-xs font-medium text-white/80 hover:text-white transition-colors max-w-[5.5rem] sm:max-w-[7rem] truncate"
              >
                {accountLabel}
              </Link>
              <div className="[&_button]:text-white [&_button]:hover:bg-white/10 [&_button]:bg-white/10 [&_button]:ring-white/25">
                <ThemeToggle />
              </div>
              <button
                type="button"
                onClick={onReserveNav}
                className="inline-flex px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-white text-foreground text-xs sm:text-sm font-medium hover:bg-white/90 transition-colors whitespace-nowrap"
              >
                Reserve
              </button>
            </div>
          </div>
        </header>

        <div className="relative z-10 mt-auto px-6 pb-10 md:pb-14 pt-32">
          <div className="max-w-screen-xl mx-auto animate-fade-up">
            <p className="font-display text-sm md:text-base text-white/80 italic tracking-tight text-balance max-w-[34ch]">
              {t("home.brand_slogan")}
            </p>
            <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.22em] text-white/70">
              {t("home.service_eyebrow")} · {active.dayLabel}
            </p>
            <h1 className="mt-3 font-display text-4xl md:text-5xl lg:text-6xl font-medium tracking-tight text-white text-balance leading-[1.05] max-w-[18ch]">
              {active.title}
            </h1>
            <p className="mt-4 text-sm text-white/75 max-w-[42ch]">
              {(t("home.order_cutoff_message") || "Order by {{time}} for today's plate").replace(
                /\{\{\s*time\s*\}\}/gi,
                formatCutoffLabel(settings.orderCutoffTime || "10:00"),
              )}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {active.orderable !== false ? (
                <button
                  type="button"
                  onClick={() => onOrder(active.id)}
                  className="px-7 py-3.5 rounded-full bg-white text-foreground text-sm font-medium hover:bg-white/90 transition-colors"
                >
                  Reserve · {moneyLabel(active.price, settings)}
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="px-7 py-3.5 rounded-full bg-white/20 text-white/70 text-sm font-medium cursor-not-allowed"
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
                className="px-7 py-3.5 rounded-full ring-1 ring-white/35 text-white text-sm font-medium hover:bg-white/10 transition-colors"
              >
                View plate
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="bg-background border-b border-hairline">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-6 py-5">
          <div className="flex gap-2 sm:gap-3 overflow-x-auto no-scrollbar">
            {meals.map((m, i) => {
              const selected = i === activeIdx;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onActiveChange(i)}
                  className={cn(
                    "relative shrink-0 h-20 w-[5.5rem] sm:h-24 sm:w-28 overflow-hidden transition-opacity",
                    selected ? "opacity-100" : "opacity-55 hover:opacity-85",
                  )}
                >
                  <img src={m.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                  <span
                    className={cn(
                      "absolute inset-x-0 bottom-0 px-1.5 py-1 text-[9px] uppercase tracking-wider text-white bg-gradient-to-t from-black/70 to-transparent",
                      selected && "font-medium",
                    )}
                  >
                    {m.dayLabel.split(" · ")[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <main>
        <HomeBelowFold t={t} settings={settings} onCatering={onCatering} denser />
      </main>
    </div>
  );
}
