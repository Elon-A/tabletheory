import { useEffect, useMemo, useState } from "react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { meals, MERCHANT_CODE, type Meal } from "@/lib/meals";
import { toast } from "sonner";
import { ArrowRight, Check, Minus, Plus } from "lucide-react";
import { z } from "zod";

type Payment = "momo" | "cod";
type Mode = "daily" | "catering";

const phoneRule = z
  .string()
  .trim()
  .min(7, "Please enter a valid phone number.")
  .max(20, "Phone number is too long.")
  .regex(/^[+0-9 ()-]+$/, "Phone number contains invalid characters.");

const dailySchema = z.object({
  address: z.string().trim().min(4, "Please add a delivery address.").max(200),
  phone: phoneRule,
  promo: z.string().trim().max(20).optional(),
});

const cateringSchema = z.object({
  contactName: z.string().trim().min(2, "Please share a contact name.").max(80),
  organisation: z.string().trim().max(120).optional(),
  phone: phoneRule,
  eventDate: z.string().trim().min(4, "Pick an event date."),
  guests: z.number().int().min(5, "Catering starts at 5 guests.").max(500),
  notes: z.string().trim().max(500).optional(),
});

export function OrderSheet({
  open,
  onOpenChange,
  initialMealId,
  initialMode = "daily",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initialMealId?: string;
  initialMode?: Mode;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [mealId, setMealId] = useState<string>(initialMealId ?? meals[0].id);
  const [payment, setPayment] = useState<Payment>("momo");
  const [quantity, setQuantity] = useState(1);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [promo, setPromo] = useState("");
  // catering
  const [contactName, setContactName] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [guests, setGuests] = useState(20);
  const [notes, setNotes] = useState("");
  const [confirmed, setConfirmed] = useState<
    | { kind: "daily"; orderNo: string; meal: Meal; total: number; payment: Payment }
    | { kind: "catering"; orderNo: string; guests: number; eventDate: string }
    | null
  >(null);

  const meal = useMemo(() => meals.find((m) => m.id === mealId) ?? meals[0], [mealId]);
  const allowMultiple = payment === "momo";
  const effectiveQty = allowMultiple ? quantity : 1;
  const total = meal.price * effectiveQty;

  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    if (initialMealId) setMealId(initialMealId);
  }, [initialMealId, initialMode, open]);

  const submitDaily = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = dailySchema.safeParse({ address, phone, promo });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please review your order.");
      return;
    }
    const orderNo = `TT-${Math.floor(100000 + Math.random() * 900000)}`;
    setConfirmed({ kind: "daily", orderNo, meal, total, payment });
  };

  const submitCatering = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = cateringSchema.safeParse({
      contactName,
      organisation,
      phone,
      eventDate,
      guests,
      notes,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please review your enquiry.");
      return;
    }
    const orderNo = `TTC-${Math.floor(100000 + Math.random() * 900000)}`;
    setConfirmed({ kind: "catering", orderNo, guests: parsed.data.guests, eventDate: parsed.data.eventDate });
  };

  const reset = () => {
    setConfirmed(null);
    setAddress("");
    setPhone("");
    setPromo("");
    setQuantity(1);
    setContactName("");
    setOrganisation("");
    setEventDate("");
    setGuests(20);
    setNotes("");
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <SheetContent className="w-full sm:max-w-md p-0 overflow-y-auto bg-card">
        {confirmed ? (
          confirmed.kind === "daily" ? (
            <DailyConfirmation
              orderNo={confirmed.orderNo}
              meal={confirmed.meal}
              total={confirmed.total}
              payment={confirmed.payment}
              onDone={() => onOpenChange(false)}
            />
          ) : (
            <CateringConfirmation
              orderNo={confirmed.orderNo}
              guests={confirmed.guests}
              eventDate={confirmed.eventDate}
              onDone={() => onOpenChange(false)}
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
                  : "Tell us about the gathering — we'll reply within the hour."}
              </SheetDescription>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface ring-1 ring-hairline">
              <ModeTab active={mode === "daily"} onClick={() => setMode("daily")} label="Daily Plate" />
              <ModeTab active={mode === "catering"} onClick={() => setMode("catering")} label="Outside Catering" />
            </div>

            {mode === "daily" ? (
              <form onSubmit={submitDaily} className="space-y-7">
                <Field label="Delivery Day">
                  <div className="grid grid-cols-2 gap-2">
                    {meals.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMealId(m.id)}
                        className={`py-3 px-4 rounded-xl text-xs font-medium transition-all ${
                          mealId === m.id
                            ? "ring-1 ring-primary bg-primary text-primary-foreground"
                            : "ring-1 ring-hairline text-muted-foreground hover:ring-foreground/20"
                        }`}
                      >
                        {m.dayLabel.replace("Today · ", "").replace("Tomorrow · ", "")}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-2 leading-relaxed">{meal.title}</p>
                </Field>

                <Field label="Payment Method">
                  <div className="space-y-2">
                    <PaymentRow
                      selected={payment === "momo"}
                      onClick={() => setPayment("momo")}
                      title="Mobile Money (Airtel/MTN)"
                      hint="Prepay • multiple orders"
                    />
                    <PaymentRow
                      selected={payment === "cod"}
                      onClick={() => {
                        setPayment("cod");
                        setQuantity(1);
                      }}
                      title="Cash on Delivery"
                      hint="Single order only"
                    />
                  </div>
                </Field>

                <Field label="Quantity">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={effectiveQty <= 1}
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="size-10 rounded-full ring-1 ring-hairline flex items-center justify-center disabled:opacity-30"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="text-base font-medium w-8 text-center">{effectiveQty}</span>
                    <button
                      type="button"
                      disabled={!allowMultiple}
                      onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                      className="size-10 rounded-full ring-1 ring-hairline flex items-center justify-center disabled:opacity-30"
                    >
                      <Plus className="size-3.5" />
                    </button>
                    {!allowMultiple && (
                      <span className="text-[11px] text-muted-foreground ml-2">
                        COD limited to one plate.
                      </span>
                    )}
                  </div>
                </Field>

                <Field label="Delivery Location">
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Plot, street, neighbourhood, city"
                    maxLength={200}
                    className="w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
                  />
                </Field>

                <Field label="Phone (WhatsApp)">
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+256 ..."
                    inputMode="tel"
                    maxLength={20}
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

                <div className="pt-2 border-t border-hairline">
                  <div className="flex justify-between items-baseline pt-4">
                    <span className="text-xs uppercase tracking-widest text-muted-foreground">Total</span>
                    <span className="font-display text-2xl font-medium">${total.toFixed(2)}</span>
                  </div>
                  <button
                    type="submit"
                    className="mt-4 w-full py-4 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                  >
                    Complete Reservation
                    <ArrowRight className="size-4" />
                  </button>
                  <p className="text-center text-[11px] text-muted-foreground mt-3">
                    Payment instructions arrive via WhatsApp upon confirmation.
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

                <Field label="Phone (WhatsApp)">
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+256 ..."
                    inputMode="tel"
                    maxLength={20}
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

                <Field label="Guests">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setGuests((g) => Math.max(5, g - 5))}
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
                    <span className="text-[11px] text-muted-foreground ml-2">5–500 guests</span>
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
                    className="mt-4 w-full py-4 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                  >
                    Send Enquiry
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
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  hint: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center justify-between p-4 rounded-xl ring-1 transition-all text-left ${
        selected ? "ring-foreground bg-surface" : "ring-hairline hover:ring-foreground/20"
      }`}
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
      <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{hint}</span>
    </button>
  );
}

function DailyConfirmation({
  orderNo,
  meal,
  total,
  payment,
  onDone,
}: {
  orderNo: string;
  meal: Meal;
  total: number;
  payment: Payment;
  onDone: () => void;
}) {
  return (
    <div className="p-8 flex flex-col h-full">
      <div className="size-12 rounded-full bg-foreground text-background flex items-center justify-center mb-6">
        <Check className="size-5" />
      </div>
      <SheetTitle className="font-display text-2xl font-medium">Reservation received.</SheetTitle>
      <SheetDescription className="text-sm text-muted-foreground mt-1">
        Order <span className="font-mono text-foreground">{orderNo}</span> — we will reach out shortly.
      </SheetDescription>

      <div className="mt-8 rounded-2xl border border-hairline p-5 bg-surface space-y-3">
        <Row k="Meal" v={meal.title} />
        <Row k="Day" v={`${meal.dayLabel} · ${meal.dateLabel}`} />
        <Row k="Total" v={`$${total.toFixed(2)}`} />
      </div>

      {payment === "momo" ? (
        <div className="mt-6 space-y-3">
          <h4 className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
            Payment instructions
          </h4>
          <div className="rounded-2xl border border-hairline p-5">
            <p className="text-sm leading-relaxed text-foreground/80">
              Dial <span className="font-mono font-medium">{MERCHANT_CODE}</span>, enter your order
              reference <span className="font-mono font-medium">{orderNo}</span>, and confirm with
              your PIN.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-hairline p-5">
          <p className="text-sm leading-relaxed text-foreground/80">
            Have <span className="font-medium">${total.toFixed(2)}</span> ready at the door. Our
            rider will reach you within the delivery window.
          </p>
        </div>
      )}

      <button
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
        Reference <span className="font-mono text-foreground">{orderNo}</span> — the kitchen will
        reply with a tailored menu and quote within the hour.
      </SheetDescription>

      <div className="mt-8 rounded-2xl border border-hairline p-5 bg-surface space-y-3">
        <Row k="Event date" v={eventDate} />
        <Row k="Guests" v={`${guests}`} />
        <Row k="Next step" v="Chef proposal + quote via WhatsApp" />
      </div>

      <button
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
