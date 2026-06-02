import { meals } from "@/lib/meals";

export type OrderStatus = "pending" | "confirmed" | "out_for_delivery" | "delivered" | "cancelled";
export type PaymentMethod = "momo" | "cod";

export type AdminOrder = {
  id: string;
  orderNo: string;
  customerName: string;
  phone: string;
  address: string;
  mealId: string;
  mealTitle: string;
  serviceDate: string;
  quantity: number;
  total: number;
  payment: PaymentMethod;
  status: OrderStatus;
  isNewCustomer: boolean;
  placedAt: string;
};

export type CustomerProfile = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  ordersCount: number;
  totalSpent: number;
  lastOrderAt: string;
  isNew: boolean;
};

export type PromoCode = {
  id: string;
  code: string;
  discountPercent: number;
  uses: number;
  maxUses: number;
  active: boolean;
  expiresAt: string;
};

export type StaffMember = {
  id: string;
  name: string;
  email: string;
  role: "customer_care" | "kitchen";
  active: boolean;
  lastActive: string;
};

export type FeedbackEntry = {
  id: string;
  mealId: string;
  mealTitle: string;
  rating: number;
  comment: string;
  customerName: string;
  createdAt: string;
};

export const ordersAcceptingNew = true;

export const mockOrders: AdminOrder[] = [
  {
    id: "1",
    orderNo: "TT-240602-001",
    customerName: "Amina Nakato",
    phone: "+256 701 234 567",
    address: "14 Acacia Avenue, Kololo",
    mealId: "tuesday",
    mealTitle: meals[0].title,
    serviceDate: "Tuesday, June 2",
    quantity: 1,
    total: 24,
    payment: "momo",
    status: "confirmed",
    isNewCustomer: false,
    placedAt: "2026-06-02T08:12:00",
  },
  {
    id: "2",
    orderNo: "TT-240602-002",
    customerName: "James Okello",
    phone: "+256 772 998 112",
    address: "Nakasero Hill Road, Block B",
    mealId: "wednesday",
    mealTitle: meals[1].title,
    serviceDate: "Wednesday, June 3",
    quantity: 2,
    total: 52,
    payment: "momo",
    status: "pending",
    isNewCustomer: true,
    placedAt: "2026-06-02T09:45:00",
  },
  {
    id: "3",
    orderNo: "TT-240602-003",
    customerName: "Sarah Mirembe",
    phone: "+256 700 445 889",
    address: "Bugolobi Flats, Apt 12",
    mealId: "tuesday",
    mealTitle: meals[0].title,
    serviceDate: "Tuesday, June 2",
    quantity: 1,
    total: 24,
    payment: "cod",
    status: "out_for_delivery",
    isNewCustomer: false,
    placedAt: "2026-06-02T07:30:00",
  },
  {
    id: "4",
    orderNo: "TT-240602-004",
    customerName: "David Kato",
    phone: "+256 781 220 334",
    address: "Ntinda Complex, Shop 4",
    mealId: "friday",
    mealTitle: meals[3].title,
    serviceDate: "Friday, June 5",
    quantity: 3,
    total: 66,
    payment: "momo",
    status: "pending",
    isNewCustomer: false,
    placedAt: "2026-06-02T11:02:00",
  },
];

export const mockCustomers: CustomerProfile[] = [
  {
    id: "c1",
    name: "Amina Nakato",
    phone: "+256 701 234 567",
    email: "amina@example.com",
    ordersCount: 14,
    totalSpent: 336,
    lastOrderAt: "2026-06-02",
    isNew: false,
  },
  {
    id: "c2",
    name: "James Okello",
    phone: "+256 772 998 112",
    ordersCount: 1,
    totalSpent: 52,
    lastOrderAt: "2026-06-02",
    isNew: true,
  },
  {
    id: "c3",
    name: "Sarah Mirembe",
    phone: "+256 700 445 889",
    ordersCount: 8,
    totalSpent: 192,
    lastOrderAt: "2026-06-02",
    isNew: false,
  },
];

export const mockPromos: PromoCode[] = [
  {
    id: "p1",
    code: "WELCOME10",
    discountPercent: 10,
    uses: 42,
    maxUses: 100,
    active: true,
    expiresAt: "2026-07-31",
  },
  {
    id: "p2",
    code: "FRIDAY5",
    discountPercent: 5,
    uses: 18,
    maxUses: 50,
    active: true,
    expiresAt: "2026-06-30",
  },
];

export const mockStaff: StaffMember[] = [
  {
    id: "s1",
    name: "Grace Nabwire",
    email: "care@tabletheory.com",
    role: "customer_care",
    active: true,
    lastActive: "2026-06-02T11:00:00",
  },
  {
    id: "s2",
    name: "Peter Mugisha",
    email: "kitchen@tabletheory.com",
    role: "kitchen",
    active: true,
    lastActive: "2026-06-02T06:30:00",
  },
];

export const mockFeedback: FeedbackEntry[] = [
  {
    id: "f1",
    mealId: "tuesday",
    mealTitle: meals[0].title,
    rating: 5,
    comment: "Perfect braising — will order again.",
    customerName: "Amina N.",
    createdAt: "2026-06-01T20:15:00",
  },
  {
    id: "f2",
    mealId: "wednesday",
    mealTitle: meals[1].title,
    rating: 4,
    comment: "Rich and earthy. Truffle could be bolder.",
    customerName: "David K.",
    createdAt: "2026-05-28T19:40:00",
  },
];

export const salesByDay = [
  { day: "Mon", revenue: 420, orders: 18 },
  { day: "Tue", revenue: 576, orders: 24 },
  { day: "Wed", revenue: 494, orders: 19 },
  { day: "Thu", revenue: 625, orders: 25 },
  { day: "Fri", revenue: 704, orders: 28 },
  { day: "Sat", revenue: 380, orders: 15 },
  { day: "Sun", revenue: 290, orders: 12 },
];

export const paymentBreakdown = [
  { method: "Mobile Money", value: 68, fill: "var(--color-primary)" },
  { method: "Cash on Delivery", value: 32, fill: "var(--color-muted-foreground)" },
];

export const popularMeals = [
  { name: "Short Rib", orders: 86 },
  { name: "Mushroom Risotto", orders: 72 },
  { name: "Seabream", orders: 61 },
  { name: "Miso Aubergine", orders: 54 },
];

export const retentionStats = {
  newCustomers: 24,
  returning: 76,
  repeatRate: 62,
};
