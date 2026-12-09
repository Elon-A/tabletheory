import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock, Leaf, Recycle } from "lucide-react";
import { FeedbackBlock } from "@/components/table-theory/feedback-block";
import { SiteFooter } from "@/components/table-theory/site-footer";
import { posts } from "@/lib/posts";
import type { AppSettings } from "@/lib/types";

export type HomeCopy = (key: string) => string;

export function HomeBelowFold({
  t,
  settings,
  onCatering,
  denser,
}: {
  t: HomeCopy;
  settings: AppSettings;
  onCatering: () => void;
  /** Slightly tighter section rhythm for Stage */
  denser?: boolean;
}) {
  const sectionY = denser ? "py-16 md:py-20" : "py-20";
  const conceptY = denser ? "py-20 md:py-24" : "py-28";

  return (
    <>
      <section className={`px-6 ${sectionY} border-t border-hairline`}>
        <div className="max-w-screen-xl mx-auto grid md:grid-cols-[1fr_auto] gap-10 items-end">
          <div className="max-w-[52ch]">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4">
              {t("home.catering_eyebrow")}
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight">
              {t("home.catering_title")}
            </h2>
            <p className="text-muted-foreground leading-relaxed mt-5 max-w-[48ch]">
              {t("home.catering_body")}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 w-full md:w-auto">
            <button
              type="button"
              onClick={onCatering}
              className="w-full sm:w-auto justify-center px-4 py-2.5 sm:px-6 sm:py-3 bg-primary text-primary-foreground rounded-full text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-2"
            >
              Catering enquiry
              <ArrowRight className="size-3.5 sm:size-4" />
            </button>
            <Link
              to="/catering"
              className="w-full sm:w-auto text-center px-4 py-2.5 sm:px-6 sm:py-3 rounded-full ring-1 ring-hairline text-xs sm:text-sm font-medium hover:ring-foreground/20 transition-all"
            >
              Learn more
            </Link>
          </div>
        </div>
      </section>

      <section id="concept" className={`bg-surface/70 border-y border-hairline`}>
        <div className={`max-w-screen-xl mx-auto px-6 ${conceptY}`}>
          <div className="max-w-[52ch] mb-16 md:mb-20">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4">
              {t("home.philosophy_eyebrow")}
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight">
              {t("home.philosophy_title") || t("home.brand_slogan")}
            </h2>
            <p className="text-muted-foreground leading-relaxed text-pretty mt-6">
              {t("home.philosophy_body")}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            <Pillar
              icon={<Clock className="size-4" />}
              title={t("home.pillar_ritual_title")}
              body={t("home.pillar_ritual_body")}
            />
            <Pillar
              icon={<Leaf className="size-4" />}
              title={t("home.pillar_local_title")}
              body={t("home.pillar_local_body")}
            />
            <Pillar
              icon={<Recycle className="size-4" />}
              title={t("home.pillar_circular_title")}
              body={t("home.pillar_circular_body")}
            />
          </div>
        </div>
      </section>

      <FeedbackBlock />

      <section id="journal" className={`px-6 ${sectionY} border-t border-hairline bg-surface/40`}>
        <div className="max-w-screen-xl mx-auto">
          <div className="flex items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4">
                {t("home.journal_eyebrow")}
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight max-w-[28ch]">
                {t("home.journal_title")}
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

      <section id="contact" className={`px-6 ${sectionY} border-t border-hairline`}>
        <div className="max-w-screen-xl mx-auto grid md:grid-cols-2 gap-16">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4">
              {t("home.contact_eyebrow")}
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight">
              {t("home.contact_title")}
            </h2>
          </div>
          <div className="space-y-6">
            <ContactRow k="Kitchen Line" v={settings.kitchenPhone} />
            <ContactRow k="WhatsApp" v={settings.whatsappPhone} />
            <ContactRow k="Hours" v={t("home.hours")} />
            <ContactRow k="Address" v={t("home.address")} />
          </div>
        </div>
      </section>

      <SiteFooter
        siteName={settings.siteName}
        tagline={t("home.footer_tagline")}
        instagramUrl={settings.instagramUrl}
        whatsappPhone={settings.whatsappPhone}
      />
    </>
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

export type HomeLayoutProps = {
  t: HomeCopy;
  settings: AppSettings;
  meals: import("@/lib/meals").Meal[];
  activeIdx: number;
  active: import("@/lib/meals").Meal;
  onActiveChange: (idx: number) => void;
  onMealClick: (meal: import("@/lib/meals").Meal) => void;
  onOrder: (mealId: string) => void;
  onReserveNav: () => void;
  onCatering: () => void;
};
