import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { SiteNav } from "@/components/table-theory/site-nav";
import { SiteFooter } from "@/components/table-theory/site-footer";
import { OrderSheet } from "@/components/table-theory/order-sheet";
import { fetchWeekMenu } from "@/lib/api/backend.functions";
import { toUiMeal, moneyLabel } from "@/lib/meal-adapter";
import { cmsDefaults, cmsSeoMeta } from "@/lib/cms";
import { pageSeoHead } from "@/lib/seo";
import {
  formatCutoffLabel,
  todayInTimezone,
} from "@/lib/datetime";
import type { AppSettings } from "@/lib/types";
import { type Meal } from "@/lib/meals";
import { Toaster } from "@/components/ui/sonner";

export const Route = createFileRoute("/menu")({
  head: ({ loaderData }) => {
    const seo = cmsSeoMeta(loaderData?.cms ?? cmsDefaults(), "menu");
    return pageSeoHead({
      title: seo.title,
      description: seo.description,
      path: "/menu",
    });
  },
  loader: async () => {
    try {
      return await fetchWeekMenu();
    } catch {
      return null;
    }
  },
  component: WeekMenuPage,
});

function WeekMenuPage() {
  const data = Route.useLoaderData();
  const defaults = cmsDefaults();
  const cms = data?.cms ?? defaults;
  const t = (key: string) => cms[key] || defaults[key] || "";
  const settings = data?.settings;
  const timezone = settings?.timezone ?? "Africa/Kampala";
  const cutoff = settings?.orderCutoffTime ?? "10:00";
  const today = todayInTimezone(timezone);

  const meals: Meal[] = useMemo(() => {
    if (!data?.meals?.length || !settings) return [];
    return data.meals.map((m) => toUiMeal(m, settings));
  }, [data, settings]);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [initialMealId, setInitialMealId] = useState(meals[0]?.id ?? "");

  const openOrder = (id: string) => {
    setInitialMealId(id);
    setSheetOpen(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SiteNav
        onReserve={() => {
          const open = meals.find((m) => m.orderable !== false);
          if (open) openOrder(open.id);
        }}
      />
      <main className="flex-1 pt-28 pb-20 px-6">
        <div className="max-w-screen-xl mx-auto">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4">
            Archive
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-medium tracking-tight text-balance leading-tight max-w-[18ch]">
            {t("menu.title")}
          </h1>
          <p className="mt-5 text-muted-foreground leading-relaxed max-w-[52ch]">{t("menu.intro")}</p>
          <p className="mt-3 text-sm text-muted-foreground">
            {(t("home.order_cutoff_message") || "Order by {{time}} for today's plate").replace(
              /\{\{\s*time\s*\}\}/gi,
              formatCutoffLabel(cutoff),
            )}
          </p>

          <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {meals.map((m) => {
              const canOrder = m.orderable !== false;
              const past = (m.serviceDate ?? "") < today;
              return (
                <article
                  key={m.id}
                  className="rounded-2xl ring-1 ring-hairline bg-card overflow-hidden flex flex-col"
                >
                  <div className="aspect-square bg-surface overflow-hidden">
                    <img src={m.image} alt={m.title} className="w-full h-full object-cover" />
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                      {m.dayLabel}
                      {past ? " · Served" : !canOrder ? " · Closed" : ""}
                    </p>
                    <h2 className="font-display text-xl font-medium tracking-tight mt-2 text-balance">
                      {m.title}
                    </h2>
                    <p className="text-sm text-muted-foreground mt-2 line-clamp-3">
                      {m.shortDescription}
                    </p>
                    <div className="mt-auto pt-5 flex items-center justify-between gap-3">
                      <span className="text-sm font-medium">
                        {settings ? moneyLabel(m.price, settings) : m.price}
                      </span>
                      {canOrder ? (
                        <button
                          type="button"
                          onClick={() => openOrder(m.id)}
                          className="text-sm font-medium underline underline-offset-4"
                        >
                          Reserve
                        </button>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {past ? "Past service" : "Cut-off passed"}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {meals.length === 0 && (
            <p className="mt-12 text-sm text-muted-foreground">
              No plates published for this week yet.
            </p>
          )}

          <p className="mt-14 text-sm text-muted-foreground">
            <Link to="/" className="underline underline-offset-4 hover:text-foreground">
              ← Back to today’s service
            </Link>
          </p>
        </div>
      </main>
      <SiteFooter
        siteName={settings?.siteName || "Table Theory"}
        tagline={t("home.footer_tagline")}
        instagramUrl={settings?.instagramUrl || ""}
        whatsappPhone={settings?.whatsappPhone || ""}
      />
      <OrderSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        initialMealId={initialMealId}
        meals={meals.filter((m) => m.orderable !== false)}
        settings={(settings ?? undefined) as AppSettings | undefined}
      />
      <Toaster position="top-center" />
    </div>
  );
}
