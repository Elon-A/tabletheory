import { jsx, jsxs } from "react/jsx-runtime";
import { Toaster as Toaster$1, toast } from "sonner";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { useState, useEffect, useMemo } from "react";
import { Sun, Moon, X, Minus, Plus, ArrowRight, Check } from "lucide-react";
import * as SheetPrimitive from "@radix-ui/react-dialog";
import { cva } from "class-variance-authority";
import { c as cn, m as meals, M as MERCHANT_CODE } from "./meals-CXwz3GYz.js";
import { z } from "zod";
const Toaster = ({ ...props }) => {
  return /* @__PURE__ */ jsx(
    Toaster$1,
    {
      className: "toaster group",
      toastOptions: {
        classNames: {
          toast: "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground"
        }
      },
      ...props
    }
  );
};
function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const stored = localStorage.getItem("tt-theme");
    const prefersDark = stored ? stored === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
    setDark(prefersDark);
    document.documentElement.classList.toggle("dark", prefersDark);
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("tt-theme", next ? "dark" : "light");
  };
  return /* @__PURE__ */ jsx(
    "button",
    {
      onClick: toggle,
      "aria-label": "Toggle theme",
      className: "size-9 rounded-full ring-1 ring-hairline flex items-center justify-center bg-card shadow-sm hover:ring-foreground/15 transition-all",
      children: dark ? /* @__PURE__ */ jsx(Sun, { className: "size-4" }) : /* @__PURE__ */ jsx(Moon, { className: "size-4" })
    }
  );
}
function SiteNav({ onReserve }) {
  return /* @__PURE__ */ jsx("nav", { className: "fixed top-0 inset-x-0 z-40 px-6 py-5 backdrop-blur-md bg-background/70 border-b border-hairline", children: /* @__PURE__ */ jsxs("div", { className: "max-w-screen-xl mx-auto flex justify-between items-center", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-8", children: [
      /* @__PURE__ */ jsx(Link, { to: "/", className: "font-display font-semibold tracking-tight text-lg", children: "Table Theory" }),
      /* @__PURE__ */ jsxs("div", { className: "hidden md:flex gap-6 text-sm font-medium text-muted-foreground", children: [
        /* @__PURE__ */ jsx(
          Link,
          {
            to: "/catering",
            className: "hover:text-foreground transition-colors",
            activeProps: { className: "text-foreground" },
            children: "Catering"
          }
        ),
        /* @__PURE__ */ jsx(
          Link,
          {
            to: "/blog",
            className: "hover:text-foreground transition-colors",
            activeProps: { className: "text-foreground" },
            children: "Journal"
          }
        ),
        /* @__PURE__ */ jsx("a", { href: "/#contact", className: "hover:text-foreground transition-colors", children: "Contact" })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
      /* @__PURE__ */ jsx(
        Link,
        {
          to: "/portal",
          className: "hidden sm:inline text-xs font-medium text-muted-foreground hover:text-foreground transition-colors",
          children: "Team"
        }
      ),
      /* @__PURE__ */ jsx(ThemeToggle, {}),
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: onReserve,
          className: "px-4 py-2 bg-primary text-primary-foreground rounded-full text-sm font-medium hover:opacity-90 transition-opacity",
          children: "Reserve Plate"
        }
      )
    ] })
  ] }) });
}
const Sheet = SheetPrimitive.Root;
const SheetPortal = SheetPrimitive.Portal;
const SheetOverlay = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SheetPrimitive.Overlay,
  {
    className: cn(
      "fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    ),
    ...props,
    ref
  }
));
SheetOverlay.displayName = SheetPrimitive.Overlay.displayName;
const sheetVariants = cva(
  "fixed z-50 gap-4 bg-background p-6 shadow-lg transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-500 data-[state=open]:animate-in data-[state=closed]:animate-out",
  {
    variants: {
      side: {
        top: "inset-x-0 top-0 border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
        bottom: "inset-x-0 bottom-0 border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
        left: "inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm",
        right: "inset-y-0 right-0 h-full w-3/4 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm"
      }
    },
    defaultVariants: {
      side: "right"
    }
  }
);
const SheetContent = React.forwardRef(({ side = "right", className, children, ...props }, ref) => /* @__PURE__ */ jsxs(SheetPortal, { children: [
  /* @__PURE__ */ jsx(SheetOverlay, {}),
  /* @__PURE__ */ jsxs(SheetPrimitive.Content, { ref, className: cn(sheetVariants({ side }), className), ...props, children: [
    /* @__PURE__ */ jsxs(SheetPrimitive.Close, { className: "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background cursor-pointer transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-secondary", children: [
      /* @__PURE__ */ jsx(X, { className: "h-4 w-4" }),
      /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Close" })
    ] }),
    children
  ] })
] }));
SheetContent.displayName = SheetPrimitive.Content.displayName;
const SheetTitle = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SheetPrimitive.Title,
  {
    ref,
    className: cn("text-lg font-semibold text-foreground", className),
    ...props
  }
));
SheetTitle.displayName = SheetPrimitive.Title.displayName;
const SheetDescription = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SheetPrimitive.Description,
  {
    ref,
    className: cn("text-sm text-muted-foreground", className),
    ...props
  }
));
SheetDescription.displayName = SheetPrimitive.Description.displayName;
const phoneRule = z.string().trim().min(7, "Please enter a valid phone number.").max(20, "Phone number is too long.").regex(/^[+0-9 ()-]+$/, "Phone number contains invalid characters.");
const dailySchema = z.object({
  address: z.string().trim().min(4, "Please add a delivery address.").max(200),
  phone: phoneRule,
  promo: z.string().trim().max(20).optional()
});
const cateringSchema = z.object({
  contactName: z.string().trim().min(2, "Please share a contact name.").max(80),
  organisation: z.string().trim().max(120).optional(),
  phone: phoneRule,
  eventDate: z.string().trim().min(4, "Pick an event date."),
  guests: z.number().int().min(5, "Catering starts at 5 guests.").max(500),
  notes: z.string().trim().max(500).optional()
});
function OrderSheet({
  open,
  onOpenChange,
  initialMealId,
  initialMode = "daily"
}) {
  const [mode, setMode] = useState(initialMode);
  const [mealId, setMealId] = useState(initialMealId ?? meals[0].id);
  const [payment, setPayment] = useState("momo");
  const [quantity, setQuantity] = useState(1);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [promo, setPromo] = useState("");
  const [contactName, setContactName] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [guests, setGuests] = useState(20);
  const [notes, setNotes] = useState("");
  const [confirmed, setConfirmed] = useState(null);
  const meal = useMemo(() => meals.find((m) => m.id === mealId) ?? meals[0], [mealId]);
  const allowMultiple = payment === "momo";
  const effectiveQty = allowMultiple ? quantity : 1;
  const total = meal.price * effectiveQty;
  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    if (initialMealId) setMealId(initialMealId);
  }, [initialMealId, initialMode, open]);
  const submitDaily = (e) => {
    e.preventDefault();
    const parsed = dailySchema.safeParse({ address, phone, promo });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please review your order.");
      return;
    }
    const orderNo = `TT-${Math.floor(1e5 + Math.random() * 9e5)}`;
    setConfirmed({ kind: "daily", orderNo, meal, total, payment });
  };
  const submitCatering = (e) => {
    e.preventDefault();
    const parsed = cateringSchema.safeParse({
      contactName,
      organisation,
      phone,
      eventDate,
      guests,
      notes
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please review your enquiry.");
      return;
    }
    const orderNo = `TTC-${Math.floor(1e5 + Math.random() * 9e5)}`;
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
  return /* @__PURE__ */ jsx(
    Sheet,
    {
      open,
      onOpenChange: (o) => {
        if (!o) reset();
        onOpenChange(o);
      },
      children: /* @__PURE__ */ jsx(SheetContent, { className: "w-full sm:max-w-md p-0 overflow-y-auto bg-card", children: confirmed ? confirmed.kind === "daily" ? /* @__PURE__ */ jsx(
        DailyConfirmation,
        {
          orderNo: confirmed.orderNo,
          meal: confirmed.meal,
          total: confirmed.total,
          payment: confirmed.payment,
          onDone: () => onOpenChange(false)
        }
      ) : /* @__PURE__ */ jsx(
        CateringConfirmation,
        {
          orderNo: confirmed.orderNo,
          guests: confirmed.guests,
          eventDate: confirmed.eventDate,
          onDone: () => onOpenChange(false)
        }
      ) : /* @__PURE__ */ jsxs("div", { className: "p-8 space-y-7", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx(SheetTitle, { className: "font-display text-2xl font-medium", children: mode === "daily" ? "Secure Your Plate" : "Catering Enquiry" }),
          /* @__PURE__ */ jsx(SheetDescription, { className: "text-sm text-muted-foreground mt-1", children: mode === "daily" ? "A simple, three-step reservation." : "Tell us about the gathering — we'll reply within the hour." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface ring-1 ring-hairline", children: [
          /* @__PURE__ */ jsx(ModeTab, { active: mode === "daily", onClick: () => setMode("daily"), label: "Daily Plate" }),
          /* @__PURE__ */ jsx(ModeTab, { active: mode === "catering", onClick: () => setMode("catering"), label: "Outside Catering" })
        ] }),
        mode === "daily" ? /* @__PURE__ */ jsxs("form", { onSubmit: submitDaily, className: "space-y-7", children: [
          /* @__PURE__ */ jsxs(Field, { label: "Delivery Day", children: [
            /* @__PURE__ */ jsx("div", { className: "grid grid-cols-2 gap-2", children: meals.map((m) => /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setMealId(m.id),
                className: `py-3 px-4 rounded-xl text-xs font-medium transition-all ${mealId === m.id ? "ring-1 ring-primary bg-primary text-primary-foreground" : "ring-1 ring-hairline text-muted-foreground hover:ring-foreground/20"}`,
                children: m.dayLabel.replace("Today · ", "").replace("Tomorrow · ", "")
              },
              m.id
            )) }),
            /* @__PURE__ */ jsx("p", { className: "text-[11px] text-muted-foreground mt-2 leading-relaxed", children: meal.title })
          ] }),
          /* @__PURE__ */ jsx(Field, { label: "Payment Method", children: /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx(
              PaymentRow,
              {
                selected: payment === "momo",
                onClick: () => setPayment("momo"),
                title: "Mobile Money (Airtel/MTN)",
                hint: "Prepay • multiple orders"
              }
            ),
            /* @__PURE__ */ jsx(
              PaymentRow,
              {
                selected: payment === "cod",
                onClick: () => {
                  setPayment("cod");
                  setQuantity(1);
                },
                title: "Cash on Delivery",
                hint: "Single order only"
              }
            )
          ] }) }),
          /* @__PURE__ */ jsx(Field, { label: "Quantity", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                disabled: effectiveQty <= 1,
                onClick: () => setQuantity((q) => Math.max(1, q - 1)),
                className: "size-10 rounded-full ring-1 ring-hairline flex items-center justify-center disabled:opacity-30",
                children: /* @__PURE__ */ jsx(Minus, { className: "size-3.5" })
              }
            ),
            /* @__PURE__ */ jsx("span", { className: "text-base font-medium w-8 text-center", children: effectiveQty }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                disabled: !allowMultiple,
                onClick: () => setQuantity((q) => Math.min(20, q + 1)),
                className: "size-10 rounded-full ring-1 ring-hairline flex items-center justify-center disabled:opacity-30",
                children: /* @__PURE__ */ jsx(Plus, { className: "size-3.5" })
              }
            ),
            !allowMultiple && /* @__PURE__ */ jsx("span", { className: "text-[11px] text-muted-foreground ml-2", children: "COD limited to one plate." })
          ] }) }),
          /* @__PURE__ */ jsx(Field, { label: "Delivery Location", children: /* @__PURE__ */ jsx(
            "input",
            {
              value: address,
              onChange: (e) => setAddress(e.target.value),
              placeholder: "Plot, street, neighbourhood, city",
              maxLength: 200,
              className: "w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
            }
          ) }),
          /* @__PURE__ */ jsx(Field, { label: "Phone (WhatsApp)", children: /* @__PURE__ */ jsx(
            "input",
            {
              value: phone,
              onChange: (e) => setPhone(e.target.value),
              placeholder: "+256 ...",
              inputMode: "tel",
              maxLength: 20,
              className: "w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
            }
          ) }),
          /* @__PURE__ */ jsx(Field, { label: "Promo Code (optional)", children: /* @__PURE__ */ jsx(
            "input",
            {
              value: promo,
              onChange: (e) => setPromo(e.target.value.toUpperCase()),
              placeholder: "TABLE10",
              maxLength: 20,
              className: "w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
            }
          ) }),
          /* @__PURE__ */ jsxs("div", { className: "pt-2 border-t border-hairline", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex justify-between items-baseline pt-4", children: [
              /* @__PURE__ */ jsx("span", { className: "text-xs uppercase tracking-widest text-muted-foreground", children: "Total" }),
              /* @__PURE__ */ jsxs("span", { className: "font-display text-2xl font-medium", children: [
                "$",
                total.toFixed(2)
              ] })
            ] }),
            /* @__PURE__ */ jsxs(
              "button",
              {
                type: "submit",
                className: "mt-4 w-full py-4 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2",
                children: [
                  "Complete Reservation",
                  /* @__PURE__ */ jsx(ArrowRight, { className: "size-4" })
                ]
              }
            ),
            /* @__PURE__ */ jsx("p", { className: "text-center text-[11px] text-muted-foreground mt-3", children: "Payment instructions arrive via WhatsApp upon confirmation." })
          ] })
        ] }) : /* @__PURE__ */ jsxs("form", { onSubmit: submitCatering, className: "space-y-7", children: [
          /* @__PURE__ */ jsx(Field, { label: "Contact Name", children: /* @__PURE__ */ jsx(
            "input",
            {
              value: contactName,
              onChange: (e) => setContactName(e.target.value),
              placeholder: "Your full name",
              maxLength: 80,
              className: "w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
            }
          ) }),
          /* @__PURE__ */ jsx(Field, { label: "Organisation (optional)", children: /* @__PURE__ */ jsx(
            "input",
            {
              value: organisation,
              onChange: (e) => setOrganisation(e.target.value),
              placeholder: "Company or team",
              maxLength: 120,
              className: "w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
            }
          ) }),
          /* @__PURE__ */ jsx(Field, { label: "Phone (WhatsApp)", children: /* @__PURE__ */ jsx(
            "input",
            {
              value: phone,
              onChange: (e) => setPhone(e.target.value),
              placeholder: "+256 ...",
              inputMode: "tel",
              maxLength: 20,
              className: "w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
            }
          ) }),
          /* @__PURE__ */ jsx(Field, { label: "Event Date", children: /* @__PURE__ */ jsx(
            "input",
            {
              type: "date",
              value: eventDate,
              onChange: (e) => setEventDate(e.target.value),
              className: "w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
            }
          ) }),
          /* @__PURE__ */ jsx(Field, { label: "Guests", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setGuests((g) => Math.max(5, g - 5)),
                className: "size-10 rounded-full ring-1 ring-hairline flex items-center justify-center",
                children: /* @__PURE__ */ jsx(Minus, { className: "size-3.5" })
              }
            ),
            /* @__PURE__ */ jsx("span", { className: "text-base font-medium w-12 text-center", children: guests }),
            /* @__PURE__ */ jsx(
              "button",
              {
                type: "button",
                onClick: () => setGuests((g) => Math.min(500, g + 5)),
                className: "size-10 rounded-full ring-1 ring-hairline flex items-center justify-center",
                children: /* @__PURE__ */ jsx(Plus, { className: "size-3.5" })
              }
            ),
            /* @__PURE__ */ jsx("span", { className: "text-[11px] text-muted-foreground ml-2", children: "5–500 guests" })
          ] }) }),
          /* @__PURE__ */ jsx(Field, { label: "What are we cooking for?", children: /* @__PURE__ */ jsx(
            "textarea",
            {
              value: notes,
              onChange: (e) => setNotes(e.target.value),
              placeholder: "Office lunch, launch, private dinner, dietary notes…",
              rows: 4,
              maxLength: 500,
              className: "w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow resize-none"
            }
          ) }),
          /* @__PURE__ */ jsxs("div", { className: "pt-2 border-t border-hairline", children: [
            /* @__PURE__ */ jsxs(
              "button",
              {
                type: "submit",
                className: "mt-4 w-full py-4 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-2",
                children: [
                  "Send Enquiry",
                  /* @__PURE__ */ jsx(ArrowRight, { className: "size-4" })
                ]
              }
            ),
            /* @__PURE__ */ jsx("p", { className: "text-center text-[11px] text-muted-foreground mt-3", children: "The kitchen replies with a tailored menu and quote within the hour." })
          ] })
        ] })
      ] }) })
    }
  );
}
function ModeTab({
  active,
  onClick,
  label
}) {
  return /* @__PURE__ */ jsx(
    "button",
    {
      type: "button",
      onClick,
      className: `py-2.5 text-xs font-medium rounded-lg transition-all ${active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`,
      children: label
    }
  );
}
function Field({ label, children }) {
  return /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
    /* @__PURE__ */ jsx("label", { className: "text-[11px] font-medium uppercase tracking-widest text-muted-foreground", children: label }),
    children
  ] });
}
function PaymentRow({
  selected,
  onClick,
  title,
  hint
}) {
  return /* @__PURE__ */ jsxs(
    "button",
    {
      type: "button",
      onClick,
      className: `w-full flex items-center justify-between p-4 rounded-xl ring-1 transition-all text-left ${selected ? "ring-foreground bg-surface" : "ring-hairline hover:ring-foreground/20"}`,
      children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
          /* @__PURE__ */ jsx(
            "div",
            {
              className: `size-4 rounded-full transition-all ${selected ? "ring-2 ring-foreground ring-offset-2 ring-offset-card bg-foreground" : "ring-1 ring-foreground/30"}`
            }
          ),
          /* @__PURE__ */ jsx("span", { className: "text-sm font-medium", children: title })
        ] }),
        /* @__PURE__ */ jsx("span", { className: "text-[10px] text-muted-foreground uppercase tracking-wider", children: hint })
      ]
    }
  );
}
function DailyConfirmation({
  orderNo,
  meal,
  total,
  payment,
  onDone
}) {
  return /* @__PURE__ */ jsxs("div", { className: "p-8 flex flex-col h-full", children: [
    /* @__PURE__ */ jsx("div", { className: "size-12 rounded-full bg-foreground text-background flex items-center justify-center mb-6", children: /* @__PURE__ */ jsx(Check, { className: "size-5" }) }),
    /* @__PURE__ */ jsx(SheetTitle, { className: "font-display text-2xl font-medium", children: "Reservation received." }),
    /* @__PURE__ */ jsxs(SheetDescription, { className: "text-sm text-muted-foreground mt-1", children: [
      "Order ",
      /* @__PURE__ */ jsx("span", { className: "font-mono text-foreground", children: orderNo }),
      " — we will reach out shortly."
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-8 rounded-2xl border border-hairline p-5 bg-surface space-y-3", children: [
      /* @__PURE__ */ jsx(Row, { k: "Meal", v: meal.title }),
      /* @__PURE__ */ jsx(Row, { k: "Day", v: `${meal.dayLabel} · ${meal.dateLabel}` }),
      /* @__PURE__ */ jsx(Row, { k: "Total", v: `$${total.toFixed(2)}` })
    ] }),
    payment === "momo" ? /* @__PURE__ */ jsxs("div", { className: "mt-6 space-y-3", children: [
      /* @__PURE__ */ jsx("h4", { className: "text-[11px] font-medium uppercase tracking-widest text-muted-foreground", children: "Payment instructions" }),
      /* @__PURE__ */ jsx("div", { className: "rounded-2xl border border-hairline p-5", children: /* @__PURE__ */ jsxs("p", { className: "text-sm leading-relaxed text-foreground/80", children: [
        "Dial ",
        /* @__PURE__ */ jsx("span", { className: "font-mono font-medium", children: MERCHANT_CODE }),
        ", enter your order reference ",
        /* @__PURE__ */ jsx("span", { className: "font-mono font-medium", children: orderNo }),
        ", and confirm with your PIN."
      ] }) })
    ] }) : /* @__PURE__ */ jsx("div", { className: "mt-6 rounded-2xl border border-hairline p-5", children: /* @__PURE__ */ jsxs("p", { className: "text-sm leading-relaxed text-foreground/80", children: [
      "Have ",
      /* @__PURE__ */ jsxs("span", { className: "font-medium", children: [
        "$",
        total.toFixed(2)
      ] }),
      " ready at the door. Our rider will reach you within the delivery window."
    ] }) }),
    /* @__PURE__ */ jsx(
      "button",
      {
        onClick: onDone,
        className: "mt-auto w-full py-4 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity",
        children: "Done"
      }
    )
  ] });
}
function CateringConfirmation({
  orderNo,
  guests,
  eventDate,
  onDone
}) {
  return /* @__PURE__ */ jsxs("div", { className: "p-8 flex flex-col h-full", children: [
    /* @__PURE__ */ jsx("div", { className: "size-12 rounded-full bg-foreground text-background flex items-center justify-center mb-6", children: /* @__PURE__ */ jsx(Check, { className: "size-5" }) }),
    /* @__PURE__ */ jsx(SheetTitle, { className: "font-display text-2xl font-medium", children: "Enquiry received." }),
    /* @__PURE__ */ jsxs(SheetDescription, { className: "text-sm text-muted-foreground mt-1", children: [
      "Reference ",
      /* @__PURE__ */ jsx("span", { className: "font-mono text-foreground", children: orderNo }),
      " — the kitchen will reply with a tailored menu and quote within the hour."
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-8 rounded-2xl border border-hairline p-5 bg-surface space-y-3", children: [
      /* @__PURE__ */ jsx(Row, { k: "Event date", v: eventDate }),
      /* @__PURE__ */ jsx(Row, { k: "Guests", v: `${guests}` }),
      /* @__PURE__ */ jsx(Row, { k: "Next step", v: "Chef proposal + quote via WhatsApp" })
    ] }),
    /* @__PURE__ */ jsx(
      "button",
      {
        onClick: onDone,
        className: "mt-auto w-full py-4 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity",
        children: "Done"
      }
    )
  ] });
}
function Row({ k, v }) {
  return /* @__PURE__ */ jsxs("div", { className: "flex justify-between gap-6 text-sm", children: [
    /* @__PURE__ */ jsx("span", { className: "text-muted-foreground shrink-0", children: k }),
    /* @__PURE__ */ jsx("span", { className: "text-foreground/90 text-right", children: v })
  ] });
}
export {
  OrderSheet as O,
  SiteNav as S,
  Toaster as T
};
