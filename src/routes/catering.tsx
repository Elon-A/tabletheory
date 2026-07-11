import { createFileRoute, Link } from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";
import { SiteNav } from "@/components/table-theory/site-nav";
import { OrderSheet } from "@/components/table-theory/order-sheet";
import { useState } from "react";
import cateringHero from "@/assets/catering-hero.jpg";
import { ArrowRight, CalendarDays, Users, Sparkles, ChefHat, ListChecks } from "lucide-react";

export const Route = createFileRoute("/catering")({
  head: () => ({
    meta: [
      { title: "Outside Catering — Table Theory" },
      {
        name: "description",
        content:
          "Considered outside catering for offices, launches and private gatherings in Kampala. Tight menus, finished on-site, delivered with care.",
      },
      { property: "og:title", content: "Outside Catering — Table Theory" },
      {
        property: "og:description",
        content:
          "Considered outside catering for offices, launches and private gatherings in Kampala.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/catering" },
    ],
    links: [{ rel: "canonical", href: "/catering" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Service",
          serviceType: "Outside Catering",
          provider: { "@type": "Organization", name: "Table Theory" },
          areaServed: "Kampala, Uganda",
          description:
            "Tailored outside catering for offices, launches and private events. Tight, considered menus finished on-site.",
        }),
      },
    ],
  }),
  component: CateringPage,
});

function CateringPage() {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav onReserve={() => setSheetOpen(true)} />

      <main className="pt-24">
        <section className="px-6 pt-12 pb-20">
          <div className="max-w-screen-xl mx-auto grid md:grid-cols-2 gap-12 lg:gap-20 items-center">
            <div className="animate-fade-up">
              <p className="text-[11px] font-medium uppercase tracking-[0.25em] text-muted-foreground mb-4">
                Outside Catering
              </p>
              <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-medium tracking-tight text-balance leading-[1.05]">
                The kitchen, brought to your gathering.
              </h1>
              <p className="text-muted-foreground leading-relaxed text-pretty mt-6 max-w-[44ch]">
                For offices, launches, and private dinners across Kampala. We design a short,
                considered menu, finish hot elements on-site, and serve food that tastes the way
                the chef intended — not the way the road tested it.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => setSheetOpen(true)}
                  className="px-7 py-3.5 bg-primary text-primary-foreground rounded-full text-sm font-medium hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2"
                >
                  Send catering enquiry
                  <ArrowRight className="size-4" />
                </button>
                <Link
                  to="/blog/$slug"
                  params={{ slug: "outside-catering-done-properly" }}
                  className="px-7 py-3.5 rounded-full ring-1 ring-hairline text-sm font-medium hover:ring-foreground/20 transition-all inline-flex items-center justify-center"
                >
                  Read our catering notes
                </Link>
              </div>
            </div>
            <div className="aspect-[4/3] rounded-3xl overflow-hidden ring-1 ring-hairline shadow-plate">
              <img
                src={cateringHero}
                alt="Minimalist office catering spread"
                width={1600}
                height={1024}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        <section className="bg-surface/70 border-y border-hairline">
          <div className="max-w-screen-xl mx-auto px-6 py-24 grid md:grid-cols-3 gap-12">
            <Pillar
              icon={<ChefHat className="size-4" />}
              title="Tight, considered menus"
              body="We propose one or two anchor dishes built around what the season is doing best — never a sprawling buffet."
            />
            <Pillar
              icon={<Sparkles className="size-4" />}
              title="Finished on-site"
              body="Hot elements are seared, glazed, and plated in the final minutes before service, the way they would be in our kitchen."
            />
            <Pillar
              icon={<ListChecks className="size-4" />}
              title="One quote, no surprises"
              body="A single per-guest rate covers food, service-ware, and delivery. No spreadsheets, no service fees in the fine print."
            />
          </div>
        </section>

        <section className="px-6 py-24">
          <div className="max-w-screen-xl mx-auto grid md:grid-cols-2 gap-16">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4">
                What we cater
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight">
                Office lunches. Launches. Private dinners.
              </h2>
              <p className="text-muted-foreground leading-relaxed mt-6 max-w-[44ch]">
                If your team needs a dependable weekly lunch, or your gathering deserves food
                people will actually talk about, we'd love to cook for you.
              </p>
            </div>
            <ul className="space-y-5">
              <Spec icon={<Users className="size-4" />} k="Group size" v="10 – 500 guests" />
              <Spec icon={<CalendarDays className="size-4" />} k="Lead time" v="48 hours minimum" />
              <Spec icon={<ChefHat className="size-4" />} k="Service style" v="Plated, family-style, or grazing" />
              <Spec icon={<Sparkles className="size-4" />} k="Dietary" v="Vegetarian, vegan, gluten-free on request" />
            </ul>
          </div>
        </section>
      </main>

      <Footer />
      <OrderSheet open={sheetOpen} onOpenChange={setSheetOpen} initialMode="catering" />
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
      <h3 className="font-medium">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
    </div>
  );
}

function Spec({ icon, k, v }: { icon: React.ReactNode; k: string; v: string }) {
  return (
    <li className="flex items-center gap-5 pb-5 border-b border-hairline">
      <span className="size-9 rounded-full ring-1 ring-hairline flex items-center justify-center text-foreground/70">
        {icon}
      </span>
      <div className="flex-1">
        <p className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">{k}</p>
        <p className="text-sm text-foreground/90 mt-1">{v}</p>
      </div>
    </li>
  );
}

function Footer() {
  return (
    <footer className="border-t border-hairline px-6 py-14 mt-12">
      <div className="max-w-screen-xl mx-auto text-[10px] text-muted-foreground uppercase tracking-widest">
        © 2026 Table Theory · Served Daily
      </div>
    </footer>
  );
}
