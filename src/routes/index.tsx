import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { SiteNav } from "@/components/table-theory/site-nav";
import { MealCarousel } from "@/components/table-theory/meal-carousel";
import { MealModal } from "@/components/table-theory/meal-modal";
import { OrderSheet } from "@/components/table-theory/order-sheet";
import { FeedbackBlock } from "@/components/table-theory/feedback-block";
import { meals, type Meal } from "@/lib/meals";
import { posts } from "@/lib/posts";
import { ArrowRight, Clock, Leaf, Recycle, Star } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Table Theory — One Plate, Served Daily" },
      {
        name: "description",
        content:
          "A daily fixed-meal delivery experience. One dish, prepared with intention, delivered to your door.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [modalMeal, setModalMeal] = useState<Meal | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<"daily" | "catering">("daily");
  const [initialMealId, setInitialMealId] = useState<string>(meals[0].id);
  const today = meals[0];

  const openOrder = (mealId: string) => {
    setInitialMealId(mealId);
    setSheetMode("daily");
    setSheetOpen(true);
    setModalMeal(null);
  };

  const openCatering = () => {
    setSheetMode("catering");
    setSheetOpen(true);
  };

  return (
    <div id="top" className="min-h-screen bg-background text-foreground">
      <SiteNav onReserve={() => openOrder(today.id)} />

      <main className="pt-24">
        {/* Hero / carousel */}
        <section className="px-6 pt-12 pb-20">
          <div className="max-w-screen-xl mx-auto flex flex-col items-center">
            <div className="text-center mb-14 animate-fade-up">
              <p className="text-xs font-medium uppercase tracking-[0.25em] text-muted-foreground mb-4">
                Today's Service
              </p>
              <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-medium tracking-tight text-balance leading-[1.05] max-w-[22ch] mx-auto">
                {today.title}
              </h1>
              {today.popular && (
                <div className="mt-6 inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  <Star className="size-3 fill-foreground stroke-none" />
                  Most Popular This Week · {today.rating?.score}/5
                </div>
              )}
            </div>

            <div className="w-full max-w-screen-xl mx-auto relative">
              <MealCarousel
                meals={meals}
                activeIdx={activeIdx}
                onActiveChange={setActiveIdx}
                onMealClick={setModalMeal}
              />

              <p className="text-center text-[11px] text-muted-foreground mt-4 uppercase tracking-widest">
                Swipe or use arrows — meals through Friday
              </p>

              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={() => openOrder(meals[activeIdx].id)}
                  className="px-7 py-3.5 bg-primary text-primary-foreground rounded-full text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  Reserve {meals[activeIdx].dayLabel.split(" · ").pop()} — ${meals[activeIdx].price.toFixed(2)}
                </button>
                <button
                  onClick={() => setModalMeal(meals[activeIdx])}
                  className="px-7 py-3.5 rounded-full ring-1 ring-hairline text-sm font-medium hover:ring-foreground/20 transition-all"
                >
                  View ingredients
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Catering CTA */}
        <section className="px-6 py-20 border-t border-hairline">
          <div className="max-w-screen-xl mx-auto grid md:grid-cols-[1fr_auto] gap-10 items-end">
            <div className="max-w-[52ch]">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4">
                Outside Catering
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight">
                Hosting more than yourself? We cater offices, launches, and private dinners.
              </h2>
              <p className="text-muted-foreground leading-relaxed mt-5 max-w-[48ch]">
                Tight, considered menus for 5 to 500 guests. The kitchen brings the dish — and
                finishes it in your room.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={openCatering}
                className="px-7 py-3.5 bg-primary text-primary-foreground rounded-full text-sm font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-2"
              >
                Catering enquiry
                <ArrowRight className="size-4" />
              </button>
              <Link
                to="/catering"
                className="px-7 py-3.5 rounded-full ring-1 ring-hairline text-sm font-medium hover:ring-foreground/20 transition-all"
              >
                Learn more
              </Link>
            </div>
          </div>
        </section>

        {/* Concept */}
        <section id="concept" className="bg-surface/70 border-y border-hairline">
          <div className="max-w-screen-xl mx-auto px-6 py-28">
            <div className="max-w-[52ch] mb-20">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4">
                The Philosophy
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight">
                Choice is a luxury. Quality is a necessity.
              </h2>
              <p className="text-muted-foreground leading-relaxed text-pretty mt-6">
                By focusing our entire kitchen on a single dish every day, we achieve a level of
                precision and freshness that traditional menus cannot match. Quiet, intentional
                dining — delivered to your door.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-12">
              <Pillar
                icon={<Clock className="size-4" />}
                title="Daily Ritual"
                body="New menu revealed at 6:00 PM every evening for the following day's service."
              />
              <Pillar
                icon={<Leaf className="size-4" />}
                title="Local Focus"
                body="Ingredients sourced exclusively from regenerative farms within a 50km radius."
              />
              <Pillar
                icon={<Recycle className="size-4" />}
                title="Circular Design"
                body="Every delivery arrives in compostable housing designed to minimise our footprint."
              />
            </div>
          </div>
        </section>

        <FeedbackBlock />

        {/* Journal */}
        <section id="journal" className="px-6 py-24 border-t border-hairline bg-surface/40">
          <div className="max-w-screen-xl mx-auto">
            <div className="flex items-end justify-between gap-6 mb-12">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4">
                  From the Journal
                </p>
                <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight max-w-[28ch]">
                  Notes on catering, office lunch, and quiet meals.
                </h2>
              </div>
              <Link
                to="/blog"
                className="hidden md:inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                All entries
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              {posts.map((p) => (
                <Link
                  key={p.slug}
                  to="/blog/$slug"
                  params={{ slug: p.slug }}
                  className="group block rounded-2xl bg-card ring-1 ring-hairline p-7 hover:ring-foreground/20 transition-all"
                >
                  <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
                    {p.topic} · {p.readMinutes} min
                  </p>
                  <h3 className="font-display text-xl font-medium tracking-tight mt-3 group-hover:underline underline-offset-4 decoration-foreground/30">
                    {p.title}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed mt-3 line-clamp-3">
                    {p.excerpt}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Contact */}
        <section id="contact" className="px-6 py-24 border-t border-hairline">
          <div className="max-w-screen-xl mx-auto grid md:grid-cols-2 gap-16">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4">
                Special Orders
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight">
                For anything outside the daily plate, call the kitchen directly.
              </h2>
            </div>
            <div className="space-y-6">
              <ContactRow k="Kitchen Line" v="+256 700 000 000" />
              <ContactRow k="WhatsApp" v="+256 700 000 000" />
              <ContactRow k="Hours" v="Tue – Sun · 10:00 – 21:00" />
              <ContactRow k="Address" v="14 Acacia Avenue, Kololo, Kampala" />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline px-6 py-14">
        <div className="max-w-screen-xl mx-auto flex flex-col md:flex-row justify-between items-start gap-10">
          <div className="space-y-3">
            <span className="font-display font-semibold tracking-tight text-lg">Table Theory</span>
            <p className="text-sm text-muted-foreground max-w-[32ch]">
              A fixed-meal delivery experience curated for the intentional diner.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-16 sm:gap-24">
            <FooterCol
              title="Connect"
              items={[
                { label: "Instagram", href: "#" },
                { label: "WhatsApp", href: "#" },
              ]}
            />
            <FooterCol
              title="Legal"
              items={[
                { label: "Privacy", href: "#" },
                { label: "Terms", href: "#" },
                { label: "Team portal", href: "/portal" },
              ]}
            />
          </div>
        </div>
        <div className="max-w-screen-xl mx-auto mt-12 pt-6 border-t border-hairline flex justify-between items-center text-[10px] text-muted-foreground uppercase tracking-widest">
          <p>© 2026 Table Theory</p>
          <p>Served Daily</p>
        </div>
      </footer>

      <MealModal
        meal={modalMeal}
        open={!!modalMeal}
        onOpenChange={(o) => !o && setModalMeal(null)}
        onReserve={(m) => openOrder(m.id)}
      />
      <OrderSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        initialMealId={initialMealId}
        initialMode={sheetMode}
      />
      <Toaster position="top-center" />
    </div>
  );
}

function Pillar({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="space-y-4">
      <div className="size-10 bg-card ring-1 ring-hairline rounded-full flex items-center justify-center text-foreground/70">
        {icon}
      </div>
      <h4 className="font-medium">{title}</h4>
      <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
    </div>
  );
}

function ContactRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline gap-6 pb-4 border-b border-hairline">
      <span className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground w-28 shrink-0">
        {k}
      </span>
      <span className="text-sm text-foreground/90">{v}</span>
    </div>
  );
}

function FooterCol({ title, items }: { title: string; items: { label: string; href: string }[] }) {
  return (
    <div className="space-y-4">
      <h5 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        {title}
      </h5>
      <ul className="text-sm space-y-2 text-foreground/80">
        {items.map((it) => (
          <li key={it.label}>
            <a href={it.href} className="hover:text-foreground transition-colors">
              {it.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
