import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { MealModal } from "@/components/table-theory/meal-modal";
import { OrderSheet } from "@/components/table-theory/order-sheet";
import { WelcomeModal } from "@/components/table-theory/welcome-modal";
import { HomeOrbit } from "@/components/table-theory/layouts/home-orbit";
import { HomeLedger } from "@/components/table-theory/layouts/home-ledger";
import { HomeStage } from "@/components/table-theory/layouts/home-stage";
import { type Meal } from "@/lib/meals";
import {
  confirmFlutterwavePayment,
  confirmPesapalPayment,
  fetchPublicMeals,
} from "@/lib/api/backend.functions";
import { toUiMeal } from "@/lib/meal-adapter";
import { cmsDefaults, cmsSeoMeta } from "@/lib/cms";
import { pageSeoHead, siteGraphJsonLd } from "@/lib/seo";
import type { AppSettings } from "@/lib/types";
import { DEFAULT_LAYOUT, DEFAULT_PALETTE, normalizeStorefrontLayout } from "@/lib/theme";
import { toast } from "sonner";

/** After returning from the gateway, offer the tracking link saved before redirecting. */
function paymentConfirmedToast(orderNo: string) {
  let trackUrl: string | null = null;
  try {
    trackUrl = window.sessionStorage.getItem(`tt-track:${orderNo}`);
  } catch {
    /* storage unavailable */
  }
  toast.success(`Payment confirmed for order ${orderNo}.`, {
    duration: 12_000,
    ...(trackUrl
      ? { action: { label: "Track order", onClick: () => window.location.assign(trackUrl!) } }
      : {}),
  });
}

export const Route = createFileRoute("/")({
  head: ({ loaderData }) => {
    const seo = cmsSeoMeta(loaderData?.cms ?? cmsDefaults(), "home");
    const settings = loaderData?.settings;
    return pageSeoHead({
      title: seo.title,
      description: seo.description,
      ogTitle: seo.ogTitle,
      ogDescription: seo.ogDescription,
      path: "/",
      jsonLd: siteGraphJsonLd({
        siteName: settings?.siteName,
        description: seo.description,
        phone: settings?.kitchenPhone || settings?.whatsappPhone,
      }),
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

const FALLBACK_SETTINGS: AppSettings = {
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
  senderApiToken: "",
  notifyTeamTelegram: false,
  telegramBotToken: "",
  telegramChatId: "",
  emailFrom: "orders@tabletheory.ug",
  teamNotifyEmail: "",
  teamNotifyWhatsapp: "",
  whatsappTemplateCustomer: "",
  whatsappTemplateTeam: "",
  emailTemplateSubject: "",
  emailTemplateBody: "",
  onlinePaymentProvider: "none",
  onlinePaymentsReady: false,
  flutterwaveEnabled: false,
  flutterwavePublicKey: "",
  flutterwaveSecretConfigured: false,
  pesapalEnabled: false,
  pesapalConsumerKey: "",
  pesapalSecretConfigured: false,
  pesapalEnvironment: "sandbox",
  pesapalIpnConfigured: false,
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
  storefrontLayout: DEFAULT_LAYOUT,
  themeBackground: DEFAULT_PALETTE.background,
  themeForeground: DEFAULT_PALETTE.foreground,
  themePrimary: DEFAULT_PALETTE.primary,
  themeSurface: DEFAULT_PALETTE.surface,
  themeAccent: DEFAULT_PALETTE.accent,
};

function Index() {
  const data = Route.useLoaderData();
  const defaults = cmsDefaults();
  const cms = data?.cms ?? defaults;
  const t = (key: string) => cms[key] || defaults[key] || "";
  const settings: AppSettings = data?.settings ?? FALLBACK_SETTINGS;
  const layout = normalizeStorefrontLayout(settings.storefrontLayout);

  const meals: Meal[] = useMemo(() => {
    if (data?.meals?.length) return data.meals.map((m) => toUiMeal(m, settings));
    return [];
  }, [data, settings]);

  const [activeIdx, setActiveIdx] = useState(0);
  const [modalMeal, setModalMeal] = useState<Meal | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<"daily" | "catering">("daily");
  const [reorderMode, setReorderMode] = useState(false);
  const [initialMealId, setInitialMealId] = useState<string>(meals[0]?.id ?? "1");
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [welcomeName, setWelcomeName] = useState("");
  const today = meals[0];
  const active = meals[activeIdx] ?? today;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("reorder") === "1") {
      window.history.replaceState({}, "", "/");
      const next = meals.find((m) => m.orderable !== false);
      if (next) {
        setReorderMode(true);
        setInitialMealId(next.id);
        setSheetMode("daily");
        setSheetOpen(true);
      } else {
        toast.message("No plates are open for ordering right now — check back soon.");
      }
      return;
    }
    if (params.get("welcome") === "1") {
      setWelcomeName((params.get("hello") || "").trim());
      setWelcomeOpen(true);
      window.history.replaceState({}, "", "/");
      return;
    }
    const cancelled = params.get("cancelled");
    if (cancelled) {
      toast.message(`Online payment cancelled for ${cancelled}.`);
      window.history.replaceState({}, "", "/");
      return;
    }

    const pesapalTracking =
      params.get("OrderTrackingId") || params.get("orderTrackingId");
    const pesapalRef =
      params.get("OrderMerchantReference") ||
      params.get("orderMerchantReference") ||
      params.get("paid") ||
      undefined;
    const provider = params.get("provider");

    if (
      pesapalTracking &&
      (provider === "pesapal" ||
        params.get("OrderNotificationType") ||
        params.get("OrderTrackingId"))
    ) {
      confirmPesapalPayment({
        data: {
          orderTrackingId: pesapalTracking,
          merchantReference: pesapalRef || undefined,
        },
      })
        .then((r) => paymentConfirmedToast(r.orderNo))
        .catch((e) =>
          toast.error(e instanceof Error ? e.message : "Could not confirm Pesapal payment."),
        )
        .finally(() => window.history.replaceState({}, "", "/"));
      return;
    }

    const transactionId = params.get("transaction_id");
    const txRef = params.get("tx_ref") || params.get("paid");
    const status = params.get("status");
    if (transactionId && status && status.toLowerCase() !== "cancelled") {
      confirmFlutterwavePayment({
        data: {
          transactionId,
          txRef: txRef || undefined,
        },
      })
        .then((r) => paymentConfirmedToast(r.orderNo))
        .catch((e) =>
          toast.error(e instanceof Error ? e.message : "Could not confirm online payment."),
        )
        .finally(() => window.history.replaceState({}, "", "/"));
    } else if (params.get("paid") && status?.toLowerCase() === "cancelled") {
      toast.message(`Payment cancelled for ${params.get("paid")}.`);
      window.history.replaceState({}, "", "/");
    }
  }, []);

  const openOrder = (mealId: string) => {
    setReorderMode(false);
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

  const overlays = (
    <>
      {today && (
        <MealModal
          meal={modalMeal}
          open={!!modalMeal}
          onOpenChange={(o) => !o && setModalMeal(null)}
          onReserve={(m) => openOrder(m.id)}
        />
      )}
      <OrderSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        initialMealId={initialMealId}
        initialMode={sheetMode}
        meals={meals}
        settings={settings}
        reorder={reorderMode}
      />
      <WelcomeModal
        open={welcomeOpen}
        onOpenChange={setWelcomeOpen}
        name={welcomeName}
        siteName={settings.siteName}
        onReserve={openFirstOrderable}
      />
      <Toaster position="top-center" />
    </>
  );

  if (!today || !active) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="font-display text-2xl font-medium">No plates scheduled yet</p>
        <p className="text-sm text-muted-foreground max-w-md">
          Upcoming daily meals will appear here once the kitchen publishes them in the admin desk.
        </p>
        {overlays}
      </div>
    );
  }

  const layoutProps = {
    t,
    settings,
    meals,
    activeIdx,
    active,
    onActiveChange: setActiveIdx,
    onMealClick: setModalMeal,
    onOrder: openOrder,
    onReserveNav: openFirstOrderable,
    onCatering: openCatering,
  };

  return (
    <>
      {layout === "ledger" ? (
        <HomeLedger {...layoutProps} />
      ) : layout === "stage" ? (
        <HomeStage {...layoutProps} />
      ) : (
        <HomeOrbit {...layoutProps} />
      )}
      {overlays}
    </>
  );
}
