import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { type Meal } from "@/lib/meals";
import {
  createCatering,
  createOrder,
  fetchLocations,
  getCurrentCustomer,
} from "@/lib/api/backend.functions";
import type { AppSettings, DeliveryLocationRecord, PaymentMethod } from "@/lib/types";
import { formatMoney } from "@/lib/types";
import { formatCutoffLabel } from "@/lib/datetime";
import { toast } from "sonner";
import { ArrowRight, Check, Minus, Plus } from "lucide-react";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { fetchReorderDefaults } from "@/lib/api/features.functions";

type Mode = "daily" | "catering";

const phoneRule = z
  .string()
  .trim()
  .min(7, "Please enter a valid phone number.")
  .max(20, "Phone number is too long.")
  .regex(/^[+0-9 ()-]+$/, "Phone number contains invalid characters.");

const emailOptional = z
  .string()
  .trim()
  .max(160)
  .optional()
  .refine((v) => !v || z.string().email().safeParse(v).success, "Please enter a valid email.");

const dailySchema = z.object({
  locationId: z.number().int().positive("Please select a delivery area."),
  addressDetail: z
    .string()
    .trim()
    .min(3, "Add a bit more detail (plot, landmark, building).")
    .max(200),
  phone: phoneRule,
  email: emailOptional,
  promo: z.string().trim().max(20).optional(),
});

const cateringSchema = z.object({
  contactName: z.string().trim().min(2, "Please share a contact name.").max(80),
  organisation: z.string().trim().max(120).optional(),
  phone: phoneRule,
  email: emailOptional,
  eventDate: z.string().trim().min(4, "Pick an event date."),
  eventLocation: z.string().trim().max(255).optional(),
  guests: z.number().int().min(10, "Catering starts at 10 guests.").max(500),
  notes: z.string().trim().max(500).optional(),
});

const defaultSettings: AppSettings = {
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
  storefrontLayout: "orbit",
  themeBackground: "#F9F7F2",
  themeForeground: "#2A2722",
  themePrimary: "#2A2722",
  themeSurface: "#F1EEE7",
  themeAccent: "#E8E4DB",
};

export function OrderSheet({
  open,
  onOpenChange,
  initialMealId,
  initialMode = "daily",
  meals = [],
  settings = defaultSettings,
  reorder = false,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initialMealId?: string;
  initialMode?: Mode;
  meals?: Meal[];
  settings?: AppSettings;
  /** "Order again": prefill quantity, payment, address and notes from the last order. */
  reorder?: boolean;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [mealId, setMealId] = useState<string>(initialMealId ?? meals[0]?.id ?? "");
  const [payment, setPayment] = useState<PaymentMethod>("momo");
  const [quantity, setQuantity] = useState(1);
  const [locationId, setLocationId] = useState<number | "">("");
  const [addressDetail, setAddressDetail] = useState("");
  const [locations, setLocations] = useState<DeliveryLocationRecord[]>([]);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [promo, setPromo] = useState("");
  const [orderComment, setOrderComment] = useState("");
  const [contactName, setContactName] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventLocation, setEventLocation] = useState("");
  const [guests, setGuests] = useState(20);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [codLimitFlash, setCodLimitFlash] = useState(false);
  const [highlightPrepaid, setHighlightPrepaid] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [signedInName, setSignedInName] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<
    | {
        kind: "daily";
        orderNo: string;
        meal: Meal;
        total: number;
        payment: PaymentMethod;
        merchantCode: string;
        trackUrl: string;
      }
    | { kind: "catering"; orderNo: string; guests: number; eventDate: string }
    | null
  >(null);

  const orderableMeals = useMemo(
    () => meals.filter((m) => m.orderable !== false),
    [meals],
  );
  const meal = useMemo(() => {
    const selected = meals.find((m) => m.id === mealId);
    if (selected && selected.orderable !== false) return selected;
    return orderableMeals[0] ?? meals[0];
  }, [mealId, meals, orderableMeals]);
  const mealOrderable = meal?.orderable !== false;
  const codMax = Math.max(1, Math.min(20, settings.codMaxQuantity || 1));
  const stockCap = meal?.platesLeft != null ? Math.max(1, meal.platesLeft) : 20;
  const maxQty = Math.min(payment === "cod" ? codMax : 20, stockCap);
  const selectedLocation =
    locationId === "" ? null : locations.find((l) => l.id === locationId) ?? null;
  const deliveryFee = selectedLocation?.deliveryFee ?? 0;
  const total = (meal?.price ?? 0) * quantity + deliveryFee;
  const cardEnabled = Boolean(settings.onlinePaymentsReady);
  const providerLabel =
    settings.onlinePaymentProvider === "pesapal" ? "Pesapal" : "Flutterwave";

  const resetForm = () => {
    setConfirmed(null);
    setAddressDetail("");
    setLocationId("");
    setPhone("");
    setEmail("");
    setPromo("");
    setOrderComment("");
    setQuantity(1);
    setPayment("momo");
    setContactName("");
    setOrganisation("");
    setEventDate("");
    setEventLocation("");
    setGuests(20);
    setNotes("");
    setCodLimitFlash(false);
    setHighlightPrepaid(false);
    setBusy(false);
  };

  const closeAndReset = () => {
    resetForm();
    onOpenChange(false);
  };

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    if (initialMealId) setMealId(initialMealId);
    setConfirmed(null);
    setBusy(false);
    fetchLocations({ data: { activeOnly: true } })
      .then((list) => setLocations(list))
      .catch(() => setLocations([]));
    getCurrentCustomer()
      .then((profile) => {
        if (!profile) {
          setSignedInName(null);
          return;
        }
        setSignedInName(profile.name);
        setCustomerName(profile.name);
        setPhone(profile.phone ?? "");
        if (profile.email) setEmail(profile.email);
        if (profile.preferredLocationId) setLocationId(profile.preferredLocationId);
        if (profile.addressDetail) setAddressDetail(profile.addressDetail);
        setContactName(profile.name);
        if (reorder) {
          void fetchReorderDefaults()
            .then((last) => {
              if (!last) return;
              if (last.locationId) setLocationId(last.locationId);
              if (last.addressDetail) setAddressDetail(last.addressDetail);
              if (last.notes) setOrderComment(last.notes);
              const pay = last.payment === "card" && !settings.onlinePaymentsReady ? "momo" : last.payment;
              setPayment(pay);
              setQuantity(Math.max(1, pay === "cod" ? Math.min(last.quantity, codMax) : last.quantity));
            })
            .catch(() => undefined);
        }
      })
      .catch(() => setSignedInName(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMealId, initialMode, open, reorder]);

  const flashCodLimit = () => {
    setCodLimitFlash(true);
    setHighlightPrepaid(true);
    window.setTimeout(() => setCodLimitFlash(false), 500);
    window.setTimeout(() => setHighlightPrepaid(false), 2200);
  };

  const selectPayment = (next: PaymentMethod) => {
    setPayment(next);
    if (next === "cod" && quantity > codMax) {
      setQuantity(codMax);
      flashCodLimit();
    }
  };

  const bumpQuantity = (delta: number) => {
    if (delta > 0 && payment === "cod" && quantity >= codMax) {
      flashCodLimit();
      return;
    }
    setQuantity(Math.max(1, Math.min(maxQty, quantity + delta)));
  };

  const submitDaily = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!meal || busy) return;
    if (meal.platesLeft === 0) {
      toast.error("Sorry — this plate is sold out. Choose another day.");
      return;
    }
    if (meal.orderable === false) {
      toast.error(
        `Today's plate is closed. Orders cut off at ${formatCutoffLabel(settings.orderCutoffTime || "10:00")}.`,
      );
      return;
    }
    const parsed = dailySchema.safeParse({
      locationId: locationId === "" ? 0 : locationId,
      addressDetail,
      phone,
      email,
      promo,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please review your order.");
      return;
    }
    setBusy(true);
    try {
      const result = await createOrder({
        data: {
          mealId: Number(meal.id),
          quantity,
          payment,
          locationId: parsed.data.locationId,
          addressDetail: parsed.data.addressDetail,
          phone: parsed.data.phone,
          email: parsed.data.email || undefined,
          customerName: customerName.trim() || signedInName || undefined,
          promoCode: parsed.data.promo || undefined,
          notes: orderComment.trim() || undefined,
          checkoutOrigin: typeof window !== "undefined" ? window.location.origin : undefined,
        },
      });
      if (result.checkoutUrl) {
        // Remember the tracking link so the payment-return screen can offer it.
        try {
          window.sessionStorage.setItem(`tt-track:${result.orderNo}`, result.trackUrl);
        } catch {
          /* storage unavailable */
        }
        window.location.href = result.checkoutUrl;
        return;
      }
      setConfirmed({
        kind: "daily",
        orderNo: result.orderNo,
        meal,
        total: result.total,
        payment,
        merchantCode: result.merchantCode,
        trackUrl: result.trackUrl,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not place order.");
    } finally {
      setBusy(false);
    }
  };

  const submitCatering = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    const parsed = cateringSchema.safeParse({
      contactName,
      organisation,
      phone,
      email,
      eventDate,
      eventLocation,
      guests,
      notes,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please review your enquiry.");
      return;
    }
    setBusy(true);
    try {
      const result = await createCatering({
        data: {
          ...parsed.data,
          email: parsed.data.email || undefined,
          eventLocation: parsed.data.eventLocation || undefined,
        },
      });
      setConfirmed({
        kind: "catering",
        orderNo: result.enquiryNo,
        guests: parsed.data.guests,
        eventDate: parsed.data.eventDate,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send enquiry.");
    } finally {
      setBusy(false);
    }
  };

  const codHint =
    codMax === 1
      ? "Cash on delivery · 1 plate max"
      : `Cash on delivery · up to ${codMax} plates`;

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          if (busy) return;
          resetForm();
          onOpenChange(false);
          return;
        }
        onOpenChange(true);
      }}
    >
      <SheetContent
        className="w-full sm:max-w-md p-0 overflow-y-auto bg-card"
        onInteractOutside={(e) => {
          if (busy || confirmed) e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        {confirmed ? (
          confirmed.kind === "daily" ? (
            <DailyConfirmation
              orderNo={confirmed.orderNo}
              meal={confirmed.meal}
              total={confirmed.total}
              payment={confirmed.payment}
              merchantCode={confirmed.merchantCode}
              trackUrl={confirmed.trackUrl}
              settings={settings}
              onDone={closeAndReset}
            />
          ) : (
            <CateringConfirmation
              orderNo={confirmed.orderNo}
              guests={confirmed.guests}
              eventDate={confirmed.eventDate}
              onDone={closeAndReset}
            />
          )
        ) : (
          <div className="p-8 space-y-7">
            <div>
              <SheetTitle className="font-display text-2xl font-medium">
                {mode === "daily" ? "Secure Your Plate" : "Catering Enquiry"}
              </SheetTitle>
              <SheetDescription className="text-sm text-muted-foreground mt-1">
                {mode === "daily"
                  ? "A simple, three-step reservation."
                  : "Tell us about the gathering. We'll reply within the hour."}
              </SheetDescription>
              {signedInName ? (
                <p className="mt-3 text-[12px] text-muted-foreground">
                  Signed in as{" "}
                  <span className="text-foreground font-medium">{signedInName}</span>
                  {" · "}
                  <Link to="/account" className="underline underline-offset-2 hover:text-foreground">
                    Manage account
                  </Link>
                </p>
              ) : (
                <p className="mt-3 text-[12px] text-muted-foreground">
                  <Link to="/account" className="underline underline-offset-2 hover:text-foreground">
                    Sign in or create an account
                  </Link>{" "}
                  to save delivery details
                  {settings.googleAuthReady ||
                  settings.facebookAuthReady ||
                  settings.instagramAuthReady
                    ? " (phone or social)"
                    : ""}
                  .
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface ring-1 ring-hairline">
              <ModeTab active={mode === "daily"} onClick={() => setMode("daily")} label="Daily Plate" />
              <ModeTab
                active={mode === "catering"}
                onClick={() => setMode("catering")}
                label="Outside Catering"
              />
            </div>

            {mode === "daily" ? (
              <form onSubmit={submitDaily} className="space-y-7">
                <Field label="Delivery Day">
                  {meals.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No upcoming plates are scheduled yet.
                    </p>
                  ) : (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        {meals.map((m) => {
                          const closed = m.orderable === false;
                          return (
                          <button
                            key={m.id}
                            type="button"
                            disabled={closed}
                            onClick={() => setMealId(m.id)}
                            className={`py-3 px-4 rounded-xl text-xs font-medium transition-all text-left ${
                              closed
                                ? "ring-1 ring-hairline text-muted-foreground/50 cursor-not-allowed"
                                : mealId === m.id
                                  ? "ring-1 ring-primary bg-primary text-primary-foreground"
                                  : "ring-1 ring-hairline text-muted-foreground hover:ring-foreground/20"
                            }`}
                          >
                            <span className="block">{m.dayLabel}</span>
                            <span className="block opacity-70 mt-0.5 font-normal">
                              {closed
                                ? m.platesLeft === 0
                                  ? "Sold out"
                                  : "Cut-off passed"
                                : m.platesLeft != null && m.platesLeft <= 10
                                  ? `${m.dateLabel} · ${m.platesLeft} left`
                                  : m.dateLabel}
                            </span>
                          </button>
                          );
                        })}
                      </div>
                      {meal && (
                        <div className="mt-3 rounded-xl bg-surface/80 ring-1 ring-hairline px-4 py-3.5">
                          <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
                            Selected plate
                          </p>
                          <p className="font-display text-lg sm:text-xl font-medium tracking-tight text-foreground leading-snug mt-1.5 text-balance">
                            {meal.title}
                          </p>
                          {meal.day === "today" && (
                            <p className="text-xs text-muted-foreground mt-2">
                              {mealOrderable
                                ? `Order by ${formatCutoffLabel(settings.orderCutoffTime || "10:00")} for today's plate`
                                : `Today's cut-off (${formatCutoffLabel(settings.orderCutoffTime || "10:00")}) has passed`}
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </Field>

                <Field label="Payment Method">
                  <div className="space-y-2">
                    <PaymentRow
                      selected={payment === "momo"}
                      onClick={() => selectPayment("momo")}
                      title="Mobile Money (Airtel/MTN)"
                      hint="Prepay · larger orders"
                      className={cn(highlightPrepaid && "animate-cod-pulse ring-foreground")}
                    />
                    {cardEnabled && (
                      <PaymentRow
                        selected={payment === "card"}
                        onClick={() => selectPayment("card")}
                        title={`Card / MoMo (${providerLabel})`}
                        hint="Prepay online"
                        className={cn(highlightPrepaid && payment !== "card" && "animate-cod-pulse")}
                      />
                    )}
                    <PaymentRow
                      selected={payment === "cod"}
                      onClick={() => selectPayment("cod")}
                      title="Cash on Delivery"
                      hint={codHint}
                    />
                  </div>
                </Field>

                <Field label="Quantity">
                  <div
                    className={cn(
                      "flex flex-wrap items-center gap-3",
                      codLimitFlash && "animate-cod-shake",
                    )}
                  >
                    <button
                      type="button"
                      disabled={quantity <= 1}
                      onClick={() => bumpQuantity(-1)}
                      className="size-10 rounded-full ring-1 ring-hairline flex items-center justify-center disabled:opacity-30"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="text-base font-medium w-8 text-center">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => bumpQuantity(1)}
                      className="size-10 rounded-full ring-1 ring-hairline flex items-center justify-center"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                  {(codLimitFlash || (payment === "cod" && quantity >= codMax)) && (
                    <div
                      className={cn(
                        "mt-3 rounded-xl bg-surface ring-1 ring-hairline px-4 py-3 text-[12px] leading-relaxed text-foreground/85",
                        codLimitFlash && "animate-fade-up",
                      )}
                    >
                      <p className="font-medium">
                        COD limit: {codMax} plate{codMax === 1 ? "" : "s"}
                      </p>
                      <p className="text-muted-foreground mt-1">
                        Need more? Switch to{" "}
                        <button
                          type="button"
                          onClick={() => selectPayment("momo")}
                          className="underline underline-offset-2 text-foreground font-medium"
                        >
                          Mobile Money
                        </button>
                        {cardEnabled ? (
                          <>
                            {" "}
                            or{" "}
                            <button
                              type="button"
                              onClick={() => selectPayment("card")}
                              className="underline underline-offset-2 text-foreground font-medium"
                            >
                              Card
                            </button>
                          </>
                        ) : null}{" "}
                        for up to 20 plates.
                      </p>
                    </div>
                  )}
                </Field>

                <Field label="Delivery area">
                  {locations.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Delivery areas are being set up. Please check back shortly.
                    </p>
                  ) : (
                    <select
                      value={locationId === "" ? "" : String(locationId)}
                      onChange={(e) =>
                        setLocationId(e.target.value ? Number(e.target.value) : "")
                      }
                      className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
                    >
                      <option value="">Select area…</option>
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.deliveryFee > 0
                            ? `${loc.name} (+${formatMoney(loc.deliveryFee, settings)})`
                            : loc.name}
                        </option>
                      ))}
                    </select>
                  )}
                </Field>

                <Field label="More details">
                  <input
                    value={addressDetail}
                    onChange={(e) => setAddressDetail(e.target.value)}
                    placeholder="Plot, street, landmark, building, floor…"
                    maxLength={200}
                    className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
                  />
                </Field>

                <Field label="Phone number">
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+256 ..."
                    inputMode="tel"
                    maxLength={20}
                    className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
                  />
                </Field>

                <Field label="Email (optional)">
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    type="email"
                    inputMode="email"
                    maxLength={160}
                    className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
                  />
                </Field>

                <Field label="Promo Code (optional)">
                  <input
                    value={promo}
                    onChange={(e) => setPromo(e.target.value.toUpperCase())}
                    placeholder="TABLE10"
                    maxLength={20}
                    className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
                  />
                </Field>

                <Field label="Comment (optional)">
                  <textarea
                    value={orderComment}
                    onChange={(e) => setOrderComment(e.target.value)}
                    placeholder="Gate code, allergies, leave with receptionist…"
                    rows={3}
                    maxLength={500}
                    className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow resize-none"
                  />
                </Field>

                <div className="pt-2 border-t border-hairline">
                  {deliveryFee > 0 && (
                    <div className="flex justify-between items-baseline pt-4 text-sm text-muted-foreground">
                      <span>Shipping</span>
                      <span>{formatMoney(deliveryFee, settings)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-baseline pt-4">
                    <span className="text-xs uppercase tracking-widest text-muted-foreground">Total</span>
                    <span className="font-display text-2xl font-medium">
                      {formatMoney(total, settings)}
                    </span>
                  </div>
                  <button
                    type="submit"
                    disabled={busy || !settings.acceptingOrders || locations.length === 0}
                    className="mt-4 w-full py-4 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {busy
                      ? payment === "card"
                        ? `Redirecting to ${providerLabel}…`
                        : "Placing…"
                      : payment === "card"
                        ? "Pay online"
                        : "Complete Reservation"}
                    <ArrowRight className="size-4" />
                  </button>
                  {!settings.acceptingOrders && (
                    <p className="text-center text-[11px] text-destructive mt-2">
                      New orders are paused right now.
                    </p>
                  )}
                  <p className="text-center text-[11px] text-muted-foreground mt-3">
                    We will confirm your order by phone once it is received.
                  </p>
                </div>
              </form>
            ) : (
              <form onSubmit={submitCatering} className="space-y-7">
                <Field label="Contact Name">
                  <input
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Your full name"
                    maxLength={80}
                    className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
                  />
                </Field>

                <Field label="Organisation (optional)">
                  <input
                    value={organisation}
                    onChange={(e) => setOrganisation(e.target.value)}
                    placeholder="Company or team"
                    maxLength={120}
                    className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
                  />
                </Field>

                <Field label="Phone number">
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+256 ..."
                    inputMode="tel"
                    maxLength={20}
                    className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
                  />
                </Field>

                <Field label="Email (optional)">
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    type="email"
                    inputMode="email"
                    maxLength={160}
                    className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
                  />
                </Field>

                <Field label="Event Date">
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
                  />
                </Field>

                <Field label="Event location">
                  <input
                    value={eventLocation}
                    onChange={(e) => setEventLocation(e.target.value)}
                    placeholder="Venue, office, or area"
                    maxLength={255}
                    className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
                  />
                </Field>

                <Field label="Guests">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setGuests((g) => Math.max(10, g - 5))}
                      className="size-10 rounded-full ring-1 ring-hairline flex items-center justify-center"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="text-base font-medium w-12 text-center">{guests}</span>
                    <button
                      type="button"
                      onClick={() => setGuests((g) => Math.min(500, g + 5))}
                      className="size-10 rounded-full ring-1 ring-hairline flex items-center justify-center"
                    >
                      <Plus className="size-3.5" />
                    </button>
                    <span className="text-[11px] text-muted-foreground ml-2">10–500 guests</span>
                  </div>
                </Field>

                <Field label="What are we cooking for?">
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Office lunch, launch, private dinner, dietary notes…"
                    rows={4}
                    maxLength={500}
                    className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow resize-none"
                  />
                </Field>

                <div className="pt-2 border-t border-hairline">
                  <button
                    type="submit"
                    disabled={busy}
                    className="mt-4 w-full py-4 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {busy ? "Sending…" : "Send Enquiry"}
                    <ArrowRight className="size-4" />
                  </button>
                  <p className="text-center text-[11px] text-muted-foreground mt-3">
                    The kitchen replies with a tailored menu and quote within the hour.
                  </p>
                </div>
              </form>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ModeTab({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`py-2.5 text-xs font-medium rounded-lg transition-all ${
        active
          ? "bg-card text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {label}
    </button>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <label className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

function PaymentRow({
  selected,
  onClick,
  title,
  hint,
  className,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  hint: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full flex items-center justify-between p-4 rounded-xl ring-1 transition-all text-left",
        selected ? "ring-foreground bg-surface" : "ring-hairline hover:ring-foreground/20",
        className,
      )}
    >
      <div className="flex items-center gap-3">
        <div
          className={`size-4 rounded-full transition-all ${
            selected
              ? "ring-2 ring-foreground ring-offset-2 ring-offset-card bg-foreground"
              : "ring-1 ring-foreground/30"
          }`}
        />
        <span className="text-sm font-medium">{title}</span>
      </div>
      <span className="text-[10px] text-muted-foreground uppercase tracking-wider text-right max-w-[40%]">
        {hint}
      </span>
    </button>
  );
}

function DailyConfirmation({
  orderNo,
  meal,
  total,
  payment,
  merchantCode,
  trackUrl,
  settings,
  onDone,
}: {
  orderNo: string;
  meal: Meal;
  total: number;
  payment: PaymentMethod;
  merchantCode: string;
  trackUrl: string;
  settings: AppSettings;
  onDone: () => void;
}) {
  return (
    <div className="p-8 flex flex-col h-full">
      <div className="size-12 rounded-full bg-foreground text-background flex items-center justify-center mb-6">
        <Check className="size-5" />
      </div>
      <SheetTitle className="font-display text-2xl font-medium">Reservation received.</SheetTitle>
      <SheetDescription className="text-sm text-muted-foreground mt-1">
        Order <span className="font-mono text-foreground">{orderNo}</span>. We will reach out shortly.
      </SheetDescription>

      <div className="mt-8 rounded-2xl border border-hairline p-5 bg-surface space-y-3">
        <Row k="Meal" v={meal.title} />
        <Row k="Day" v={`${meal.dayLabel} · ${meal.dateLabel}`} />
        <Row k="Total" v={formatMoney(total, settings)} />
      </div>

      {payment === "momo" ? (
        <div className="mt-6 space-y-3">
          <h4 className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
            Payment instructions
          </h4>
          <div className="rounded-2xl border border-hairline p-5">
            <p className="text-sm leading-relaxed text-foreground/80">
              Dial <span className="font-mono font-medium">{merchantCode}</span>, enter reference{" "}
              <span className="font-mono font-medium">{orderNo}</span>, and confirm with your PIN.
            </p>
          </div>
        </div>
      ) : payment === "card" ? (
        <div className="mt-6 rounded-2xl border border-hairline p-5">
          <p className="text-sm leading-relaxed text-foreground/80">
            Online payment received. We will confirm delivery shortly.
          </p>
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-hairline p-5">
          <p className="text-sm leading-relaxed text-foreground/80">
            Have <span className="font-medium">{formatMoney(total, settings)}</span> ready at the
            door. Our rider will reach you within the delivery window.
          </p>
        </div>
      )}

      <a
        href={trackUrl}
        className="mt-6 block text-center w-full py-3 rounded-xl ring-1 ring-hairline text-sm font-medium hover:bg-surface transition-colors"
      >
        Track your order →
      </a>
      <p className="mt-2 text-[11px] text-muted-foreground text-center">
        We've also sent this link to your email, if you gave one.
      </p>

      <button
        type="button"
        onClick={onDone}
        className="mt-auto w-full py-4 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
      >
        Done
      </button>
    </div>
  );
}

function CateringConfirmation({
  orderNo,
  guests,
  eventDate,
  onDone,
}: {
  orderNo: string;
  guests: number;
  eventDate: string;
  onDone: () => void;
}) {
  return (
    <div className="p-8 flex flex-col h-full">
      <div className="size-12 rounded-full bg-foreground text-background flex items-center justify-center mb-6">
        <Check className="size-5" />
      </div>
      <SheetTitle className="font-display text-2xl font-medium">Enquiry received.</SheetTitle>
      <SheetDescription className="text-sm text-muted-foreground mt-1">
        Reference <span className="font-mono text-foreground">{orderNo}</span>. The kitchen will
        reply with a tailored menu and quote within the hour.
      </SheetDescription>

      <div className="mt-8 rounded-2xl border border-hairline p-5 bg-surface space-y-3">
        <Row k="Event date" v={eventDate} />
        <Row k="Guests" v={`${guests}`} />
        <Row k="Next step" v="Chef proposal + quote by phone or email" />
      </div>

      <button
        type="button"
        onClick={onDone}
        className="mt-auto w-full py-4 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity"
      >
        Done
      </button>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-6 text-sm">
      <span className="text-muted-foreground shrink-0">{k}</span>
      <span className="text-foreground/90 text-right">{v}</span>
    </div>
  );
}
