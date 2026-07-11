import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { SiteNav } from "@/components/table-theory/site-nav";
import { SiteFooter } from "@/components/table-theory/site-footer";
import { MealCarousel } from "@/components/table-theory/meal-carousel";
import { MealModal } from "@/components/table-theory/meal-modal";
import { OrderSheet } from "@/components/table-theory/order-sheet";
import { FeedbackBlock } from "@/components/table-theory/feedback-block";
import { type Meal } from "@/lib/meals";
import { posts } from "@/lib/posts";
import { confirmFlutterwavePayment, fetchPublicMeals } from "@/lib/api/backend.functions";
import { toUiMeal, moneyLabel } from "@/lib/meal-adapter";
import { cmsDefaults, cmsSeoMeta } from "@/lib/cms";
import { pageSeoHead } from "@/lib/seo";
import { formatCutoffLabel } from "@/lib/datetime";
import type { AppSettings } from "@/lib/types";
import { ArrowRight, Clock, Leaf, Recycle, Star } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: ({ loaderData }) => {
    const seo = cmsSeoMeta(loaderData?.cms ?? cmsDefaults(), "home");
    return pageSeoHead({
      title: seo.title,
      description: seo.description,
      ogTitle: seo.ogTitle,
      ogDescription: seo.ogDescription,
      path: "/",
    });
  },
  loader: async () => {
    try {
      return await fetchPublicMeals();
    } catch {
      return null;
    }
  },
  component: Index,
});

function Index() {
  const data = Route.useLoaderData();
  const defaults = cmsDefaults();
  const cms = data?.cms ?? defaults;
  const t = (key: string) => cms[key] || defaults[key] || "";
  const settings: AppSettings = data?.settings ?? {
    currencyCode: "UGX",
    currencySymbol: "USh",
    currencyDecimals: 0,
    timezone: "Africa/Kampala",
    orderCutoffTime: "10:00",
    acceptingOrders: true,
    merchantCode: "MTN: *165*3# • Code 247813",
    kitchenPhone: "+256 700 000 000",
    whatsappPhone: "+256 700 000 000",
    siteName: "Table Theory",
    codMaxQuantity: 1,
    requireCallForCodNew: true,
    notifyWhatsappEnabled: false,
    notifyEmailEnabled: false,
    notifyOnNewOrder: true,
    notifyCustomerWhatsapp: true,
    notifyTeamWhatsapp: true,
    notifyTeamEmail: true,
    whatsappMode: "webhook",
    whatsappWebhookUrl: "",
    whatsappApiToken: "",
    emailMode: "webhook",
    emailWebhookUrl: "",
    emailFrom: "orders@tabletheory.com",
    teamNotifyEmail: "",
    teamNotifyWhatsapp: "",
    whatsappTemplateCustomer: "",
    whatsappTemplateTeam: "",
    emailTemplateSubject: "",
    emailTemplateBody: "",
    flutterwaveEnabled: false,
    flutterwavePublicKey: "",
    flutterwaveSecretConfigured: false,
    googleAuthEnabled: false,
    googleClientId: "",
    googleSecretConfigured: false,
    googleAuthReady: false,
    facebookAuthEnabled: false,
    instagramAuthEnabled: false,
    facebookAppId: "",
    facebookSecretConfigured: false,
    facebookAuthReady: false,
    instagramAuthReady: false,
    googleMapsBrowserKey: "",
    instagramUrl: "https://www.instagram.com/",
    displayFont: "instrument-sans",
    bodyFont: "inter",
    faviconUrl: "",
  };
  const meals: Meal[] = useMemo(() => {
    if (data?.meals?.length) return data.meals.map((m) => toUiMeal(m, settings));
    return [];
  }, [data, settings]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [modalMeal, setModalMeal] = useState<Meal | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<"daily" | "catering">("daily");
  const [initialMealId, setInitialMealId] = useState<string>(meals[0]?.id ?? "1");
  const today = meals[0];
  const active = meals[activeIdx] ?? today;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const transactionId = params.get("transaction_id");
    const txRef = params.get("tx_ref") || params.get("paid");
    const status = params.get("status");
    const cancelled = params.get("cancelled");
    if (cancelled) {
      toast.message(`Online payment cancelled for ${cancelled}.`);
      window.history.replaceState({}, "", "/");
      return;
    }
    if (transactionId && status && status.toLowerCase() !== "cancelled") {
      confirmFlutterwavePayment({
        data: {
          transactionId,
          txRef: txRef || undefined,
        },
      })
        .then((r) => toast.success(`Payment confirmed for order ${r.orderNo}.`))
        .catch((e) =>
          toast.error(e instanceof Error ? e.message : "Could not confirm Flutterwave payment."),
        )
        .finally(() => window.history.replaceState({}, "", "/"));
    } else if (params.get("paid") && status?.toLowerCase() === "cancelled") {
      toast.message(`Payment cancelled for ${params.get("paid")}.`);
      window.history.replaceState({}, "", "/");
    }
  }, []);

  const openOrder = (mealId: string) => {
    setInitialMealId(mealId);
    setSheetMode("daily");
    setSheetOpen(true);
    setModalMeal(null);
  };

  const openFirstOrderable = () => {
    const next = meals.find((m) => m.orderable !== false) ?? meals[0];
    if (next) openOrder(next.id);
  };

  const openCatering = () => {
    setSheetMode("catering");
    setSheetOpen(true);
  };

  if (!today) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="font-display text-2xl font-medium">No plates scheduled yet</p>
        <p className="text-sm text-muted-foreground max-w-md">
          Upcoming daily meals will appear here once the kitchen publishes them in the admin desk.
        </p>
      </div>
    );
  }

  return (
    <div id="top" className="min-h-screen bg-background text-foreground">
      <SiteNav onReserve={openFirstOrderable} />

      <main className="pt-24">
        {/* Hero / carousel */}
        <section className="px-6 pt-12 pb-20">
          <div className="max-w-screen-xl mx-auto flex flex-col items-center">
            <div className="text-center mb-14 animate-fade-up">
              <p className="text-xs font-medium uppercase tracking-[0.25em] text-muted-foreground mb-4">
                {t("home.service_eyebrow")}
              </p>
              <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-medium tracking-tight text-balance leading-[1.05] max-w-[22ch] mx-auto transition-opacity duration-300">
                {active.title}
              </h1>
              <p className="mt-3 text-sm text-muted-foreground">{active.dayLabel}</p>
              {active.popular && (
                <div className="mt-6 inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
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
                onActiveChange={setActiveIdx}
                onMealClick={setModalMeal}
              />

              <p className="text-center text-[11px] text-muted-foreground mt-4 uppercase tracking-widest">
                Swipe or use arrows — meals through the week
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

              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
                {active.orderable !== false ? (
                  <button
                    onClick={() => openOrder(active.id)}
                    className="px-7 py-3.5 bg-primary text-primary-foreground rounded-full text-sm font-medium hover:opacity-90 transition-opacity"
                  >
                    Reserve {active.dayLabel.split(" · ").pop()} — {moneyLabel(active.price, settings)}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="px-7 py-3.5 rounded-full bg-muted text-muted-foreground text-sm font-medium cursor-not-allowed"
                  >
                    {active.day === "today" ? "Today’s cut-off passed" : "Not available"}
                  </button>
                )}
                <button
                  onClick={() => setModalMeal(active)}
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
                {t("home.catering_eyebrow")}
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight">
                {t("home.catering_title")}
              </h2>
              <p className="text-muted-foreground leading-relaxed mt-5 max-w-[48ch]">
                {t("home.catering_body")}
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
                {t("home.philosophy_eyebrow")}
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight">
                {t("home.philosophy_title")}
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

        {/* Journal */}
        <section id="journal" className="px-6 py-24 border-t border-hairline bg-surface/40">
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

        {/* Contact */}
        <section id="contact" className="px-6 py-24 border-t border-hairline">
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
      </main>

      <SiteFooter
        siteName={settings.siteName}
        tagline={t("home.footer_tagline")}
        instagramUrl={settings.instagramUrl}
        whatsappPhone={settings.whatsappPhone}
      />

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
        meals={meals}
        settings={settings}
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
