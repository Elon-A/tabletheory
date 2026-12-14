export type DiscountType = "percent" | "flat";
export type OrderStatus = "pending" | "confirmed" | "out_for_delivery" | "delivered" | "cancelled";
export type PaymentMethod = "momo" | "cod" | "card";
/** Which gateway handles online card / MoMo checkout */
export type OnlinePaymentProvider = "none" | "flutterwave" | "pesapal";
export type PesapalEnvironment = "sandbox" | "live";
export type StaffRole = "admin" | "manager" | "staff" | "kitchen" | "rider";
export type CallOutcome = "reached" | "no_answer" | "confirmed" | "issue";
export type NotifyChannel = "whatsapp" | "email";
export type NotifyStatus = "queued" | "sent" | "failed" | "skipped";
export type StorefrontLayoutId = "orbit" | "ledger" | "stage";

export type AppSettings = {
  currencyCode: string;
  currencySymbol: string;
  currencyDecimals: number;
  /** IANA timezone for “today” / meal day labels (e.g. Africa/Kampala) */
  timezone: string;
  /** HH:mm cut-off for ordering today's plate (business timezone) */
  orderCutoffTime: string;
  acceptingOrders: boolean;
  merchantCode: string;
  kitchenPhone: string;
  whatsappPhone: string;
  siteName: string;
  /** Max plates allowed with cash on delivery */
  codMaxQuantity: number;
  /** Ops / automation */
  requireCallForCodNew: boolean;
  notifyWhatsappEnabled: boolean;
  notifyEmailEnabled: boolean;
  notifyOnNewOrder: boolean;
  notifyCustomerWhatsapp: boolean;
  notifyTeamWhatsapp: boolean;
  notifyTeamEmail: boolean;
  whatsappMode: "webhook" | "log_only";
  whatsappWebhookUrl: string;
  whatsappApiToken: string;
  /** webhook = custom URL · sender = Sender.net API · log_only = dry run */
  emailMode: "webhook" | "sender" | "log_only";
  emailWebhookUrl: string;
  /** Sender.net API access token (Bearer). Never expose on the storefront. */
  senderApiToken: string;
  /** True when a Sender.net token is stored (admin DTO only). */
  senderApiTokenConfigured?: boolean;
  /** Telegram kitchen alerts (bot token is a secret; never sent to the storefront). */
  notifyTeamTelegram: boolean;
  telegramBotToken: string;
  telegramBotTokenConfigured?: boolean;
  telegramChatId: string;
  emailFrom: string;
  teamNotifyEmail: string;
  teamNotifyWhatsapp: string;
  whatsappTemplateCustomer: string;
  whatsappTemplateTeam: string;
  emailTemplateSubject: string;
  emailTemplateBody: string;
  /** Active online checkout gateway (card / MoMo redirect) */
  onlinePaymentProvider: OnlinePaymentProvider;
  /** True when the selected provider has credentials and can take card payments */
  onlinePaymentsReady: boolean;
  /** Flutterwave keys (used when onlinePaymentProvider === "flutterwave") */
  flutterwaveEnabled: boolean;
  flutterwavePublicKey: string;
  /** True when a secret key is stored (never expose the secret itself) */
  flutterwaveSecretConfigured: boolean;
  /** Pesapal keys (used when onlinePaymentProvider === "pesapal") */
  pesapalEnabled: boolean;
  pesapalConsumerKey: string;
  pesapalSecretConfigured: boolean;
  pesapalEnvironment: PesapalEnvironment;
  pesapalIpnConfigured: boolean;
  /** Customer sign-in with Google */
  googleAuthEnabled: boolean;
  googleClientId: string;
  /** True when a client secret is stored (never expose the secret itself) */
  googleSecretConfigured: boolean;
  /** Ready for storefront (enabled + client id + secret) */
  googleAuthReady: boolean;
  /** Meta (Facebook / Instagram) customer sign-in */
  facebookAuthEnabled: boolean;
  instagramAuthEnabled: boolean;
  facebookAppId: string;
  facebookSecretConfigured: boolean;
  facebookAuthReady: boolean;
  instagramAuthReady: boolean;
  /** Google Maps JavaScript API key (browser) for live tracking */
  googleMapsBrowserKey: string;
  /** Public Instagram profile URL for the footer */
  instagramUrl: string;
  /** Browser tab favicon path (e.g. /uploads/brand/favicon-….png) */
  faviconUrl: string;
  /** Google Font id for headlines / brand (`font-display`) */
  displayFont: string;
  /** Google Font id for body UI text (`font-sans`) */
  bodyFont: string;
  /** Homepage layout template */
  storefrontLayout: StorefrontLayoutId;
  /** Storefront light-mode palette (hex) */
  themeBackground: string;
  themeForeground: string;
  themePrimary: string;
  themeSurface: string;
  themeAccent: string;
};

export type DeliveryLocationRecord = {
  id: number;
  name: string;
  active: boolean;
  sortOrder: number;
  deliveryFee: number;
};

export type MealRecord = {
  id: number;
  slug: string;
  serviceDate: string;
  title: string;
  shortDescription: string;
  longDescription: string;
  price: number;
  imageUrl: string;
  ingredients: string[];
  allergens: string[];
  isPopular: boolean;
  available: boolean;
  /** Daily cap on plates; null = unlimited. */
  maxPlates?: number | null;
  /** Plates still orderable when capped; null = unlimited. */
  platesLeft?: number | null;
  day: "today" | "tomorrow" | "later";
  dayLabel: string;
  dateLabel: string;
  rating?: { score: number; count: number };
};

export type PromoRecord = {
  id: number;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  uses: number;
  maxUses: number | null;
  active: boolean;
  startsAt: string | null;
  expiresAt: string | null;
};

export type OrderRecord = {
  id: number;
  orderNo: string;
  customerId: number | null;
  customerName: string;
  phone: string;
  address: string;
  mealId: number | null;
  mealTitle: string;
  serviceDate: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  total: number;
  currencyCode: string;
  promoCode: string | null;
  payment: PaymentMethod;
  status: OrderStatus;
  isNewCustomer: boolean;
  callConfirmed: boolean;
  callConfirmedAt: string | null;
  callNotes: string | null;
  /** COD + first-time needs a call before confirm when setting enabled */
  needsCallBeforeConfirm: boolean;
  paymentReceived: boolean;
  paymentReceivedAt: string | null;
  deliveryLocationId: number | null;
  addressDetail: string | null;
  /** Customer note left at checkout */
  notes: string | null;
  placedAt: string;
  /** Desk staff who claimed this order from the pool */
  claimedBy: number | null;
  claimedByName: string | null;
  claimedAt: string | null;
  riderId?: number | null;
  riderName?: string | null;
  riderAssignedAt?: string | null;
  riderPickedUpAt?: string | null;
  deliveredAt?: string | null;
  riderLat?: number | null;
  riderLng?: number | null;
  riderLocationAt?: string | null;
  destinationLat?: number | null;
  destinationLng?: number | null;
  locationName?: string | null;
};

export type DeliveryOrderRecord = OrderRecord & {
  claimedBy: number | null;
  claimedByName: string | null;
  claimedAt: string | null;
  riderId: number | null;
  riderName: string | null;
  riderAssignedAt: string | null;
  riderPickedUpAt: string | null;
  deliveredAt: string | null;
  riderLat: number | null;
  riderLng: number | null;
  riderLocationAt: string | null;
  destinationLat: number | null;
  destinationLng: number | null;
  locationName: string | null;
};

export type OrderStaffNoteKind = "note" | "call" | "claim" | "release";

export type OrderStaffNote = {
  id: number;
  orderId: number;
  staffId: number | null;
  staffName: string;
  body: string;
  kind: OrderStaffNoteKind;
  createdAt: string;
};

/** Forward-only kitchen workflow. Delivered/cancelled are terminal (managers can reopen cancelled). */
export function allowedNextStatuses(
  current: OrderStatus,
  opts?: { isManager?: boolean },
): OrderStatus[] {
  switch (current) {
    case "pending":
      return ["confirmed", "cancelled"];
    case "confirmed":
      return ["out_for_delivery", "cancelled"];
    case "out_for_delivery":
      return ["delivered", "cancelled"];
    case "delivered":
      return [];
    case "cancelled":
      return opts?.isManager ? ["pending"] : [];
    default:
      return [];
  }
}

export function statusLabel(status: OrderStatus) {
  return status.replace(/_/g, " ");
}

export type CustomerRecord = {
  id: number;
  name: string | null;
  phone: string | null;
  email: string | null;
  notes: string | null;
  forcePrepaid: boolean;
  blocked: boolean;
  blockedReason: string | null;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  firstOrderAt: string | null;
  isNew: boolean;
  customerType: "first_time" | "repeat";
};

export type CustomerCallLog = {
  id: number;
  customerId: number;
  orderId: number | null;
  staffName: string | null;
  notes: string;
  outcome: CallOutcome;
  createdAt: string;
};

export type CustomerDetail = CustomerRecord & {
  orders: OrderRecord[];
  callLogs: CustomerCallLog[];
  paymentBreakdown: { momo: number; cod: number };
  patterns: {
    avgOrderValue: number;
    preferredPayment: PaymentMethod | null;
    cancelRate: number;
    daysSinceLastOrder: number | null;
  };
};

export type NotificationRecord = {
  id: number;
  channel: NotifyChannel;
  recipient: string;
  subject: string | null;
  body: string;
  relatedOrderNo: string | null;
  status: NotifyStatus;
  errorMessage: string | null;
  createdAt: string;
  sentAt: string | null;
};

export type StaffRecord = {
  id: number;
  name: string;
  email: string;
  role: StaffRole;
  active: boolean;
  lastActive: string | null;
};

export type FeedbackRecord = {
  id: number;
  mealId: number | null;
  mealTitle: string;
  rating: number;
  comment: string;
  customerName: string;
  createdAt: string;
};

export type CateringStatus = "new" | "contacted" | "quoted" | "won" | "lost" | "closed";

export type CateringEnquiryRecord = {
  id: number;
  enquiryNo: string;
  contactName: string;
  organisation: string | null;
  phone: string;
  email: string | null;
  eventDate: string;
  eventLocation: string | null;
  guests: number;
  /** Customer note from the public enquiry form */
  notes: string | null;
  /** Internal staff notes (follow-ups, quote details, etc.) */
  staffNotes: string | null;
  status: CateringStatus;
  reminderAt: string | null;
  contactedAt: string | null;
  createdAt: string;
};

export function cateringStatusLabel(status: CateringStatus) {
  switch (status) {
    case "new":
      return "New";
    case "contacted":
      return "Contacted";
    case "quoted":
      return "Quoted";
    case "won":
      return "Won";
    case "lost":
      return "Lost";
    case "closed":
      return "Closed";
  }
}

export type AnalyticsSnapshot = {
  salesByDay: { day: string; revenue: number; orders: number }[];
  paymentBreakdown: { method: string; value: number }[];
  popularMeals: { name: string; orders: number }[];
  retention: { newCustomers: number; returning: number; repeatRate: number };
  todayRevenue: number;
  pendingOrders: number;
};

/** Compute discount amount from a promo against a subtotal. */
export function computeDiscount(
  subtotal: number,
  promo: Pick<PromoRecord, "discountType" | "discountValue"> | null,
): number {
  if (!promo || subtotal <= 0) return 0;
  if (promo.discountType === "percent") {
    return Math.min(subtotal, Math.round((subtotal * promo.discountValue) / 100));
  }
  return Math.min(subtotal, promo.discountValue);
}

/** Why a plate can't be ordered (sold out beats cut-off). */
export function mealClosedLabel(meal: Pick<MealRecord, "day" | "platesLeft">) {
  if (meal.platesLeft === 0) return "Sold out";
  return meal.day === "today" ? "Today’s cut-off passed" : "Not available";
}

/** "Only 3 left" when a capped plate is running low; null otherwise. */
export function platesLeftLabel(meal: Pick<MealRecord, "platesLeft">, threshold = 10) {
  const n = meal.platesLeft;
  if (n == null || n <= 0 || n > threshold) return null;
  return `Only ${n} left`;
}

export function formatMoney(
  amount: number,
  settings: Pick<AppSettings, "currencyCode" | "currencySymbol" | "currencyDecimals">,
): string {
  const decimals = settings.currencyDecimals;
  const formatted = amount.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${settings.currencySymbol} ${formatted}`;
}
