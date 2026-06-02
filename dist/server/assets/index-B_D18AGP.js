import { jsx, jsxs } from "react/jsx-runtime";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { useState, useCallback, useEffect } from "react";
import { S as SiteNav, O as OrderSheet, T as Toaster } from "./order-sheet-BTjkCbek.js";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, X, Star, Clock, Leaf, Recycle } from "lucide-react";
import { c as cn, m as meals } from "./meals-CXwz3GYz.js";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import * as SheetPrimitive from "@radix-ui/react-dialog";
import { toast } from "sonner";
import { z } from "zod";
import { p as posts } from "./router-CCuGEN4w.js";
import "clsx";
import "tailwind-merge";
import "@tanstack/react-query";
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline: "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline"
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);
const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return /* @__PURE__ */ jsx(Comp, { className: cn(buttonVariants({ variant, size, className })), ref, ...props });
  }
);
Button.displayName = "Button";
const CarouselContext = React.createContext(null);
function useCarousel() {
  const context = React.useContext(CarouselContext);
  if (!context) {
    throw new Error("useCarousel must be used within a <Carousel />");
  }
  return context;
}
const Carousel = React.forwardRef(({ orientation = "horizontal", opts, setApi, plugins, className, children, ...props }, ref) => {
  const [carouselRef, api] = useEmblaCarousel(
    {
      ...opts,
      axis: orientation === "horizontal" ? "x" : "y"
    },
    plugins
  );
  const [canScrollPrev, setCanScrollPrev] = React.useState(false);
  const [canScrollNext, setCanScrollNext] = React.useState(false);
  const onSelect = React.useCallback((api2) => {
    if (!api2) {
      return;
    }
    setCanScrollPrev(api2.canScrollPrev());
    setCanScrollNext(api2.canScrollNext());
  }, []);
  const scrollPrev = React.useCallback(() => {
    api?.scrollPrev();
  }, [api]);
  const scrollNext = React.useCallback(() => {
    api?.scrollNext();
  }, [api]);
  const handleKeyDown = React.useCallback(
    (event) => {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollPrev();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollNext();
      }
    },
    [scrollPrev, scrollNext]
  );
  React.useEffect(() => {
    if (!api || !setApi) {
      return;
    }
    setApi(api);
  }, [api, setApi]);
  React.useEffect(() => {
    if (!api) {
      return;
    }
    onSelect(api);
    api.on("reInit", onSelect);
    api.on("select", onSelect);
    return () => {
      api?.off("select", onSelect);
    };
  }, [api, onSelect]);
  return /* @__PURE__ */ jsx(
    CarouselContext.Provider,
    {
      value: {
        carouselRef,
        api,
        opts,
        orientation: orientation || (opts?.axis === "y" ? "vertical" : "horizontal"),
        scrollPrev,
        scrollNext,
        canScrollPrev,
        canScrollNext
      },
      children: /* @__PURE__ */ jsx(
        "div",
        {
          ref,
          onKeyDownCapture: handleKeyDown,
          className: cn("relative", className),
          role: "region",
          "aria-roledescription": "carousel",
          ...props,
          children
        }
      )
    }
  );
});
Carousel.displayName = "Carousel";
const CarouselContent = React.forwardRef(
  ({ className, ...props }, ref) => {
    const { carouselRef, orientation } = useCarousel();
    return /* @__PURE__ */ jsx("div", { ref: carouselRef, className: "overflow-hidden", children: /* @__PURE__ */ jsx(
      "div",
      {
        ref,
        className: cn(
          "flex",
          orientation === "horizontal" ? "-ml-4" : "-mt-4 flex-col",
          className
        ),
        ...props
      }
    ) });
  }
);
CarouselContent.displayName = "CarouselContent";
const CarouselItem = React.forwardRef(
  ({ className, ...props }, ref) => {
    const { orientation } = useCarousel();
    return /* @__PURE__ */ jsx(
      "div",
      {
        ref,
        role: "group",
        "aria-roledescription": "slide",
        className: cn(
          "min-w-0 shrink-0 grow-0 basis-full",
          orientation === "horizontal" ? "pl-4" : "pt-4",
          className
        ),
        ...props
      }
    );
  }
);
CarouselItem.displayName = "CarouselItem";
const CarouselPrevious = React.forwardRef(
  ({ className, variant = "outline", size = "icon", ...props }, ref) => {
    const { orientation, scrollPrev, canScrollPrev } = useCarousel();
    return /* @__PURE__ */ jsxs(
      Button,
      {
        ref,
        variant,
        size,
        className: cn(
          "absolute  h-8 w-8 rounded-full",
          orientation === "horizontal" ? "-left-12 top-1/2 -translate-y-1/2" : "-top-12 left-1/2 -translate-x-1/2 rotate-90",
          className
        ),
        disabled: !canScrollPrev,
        onClick: scrollPrev,
        ...props,
        children: [
          /* @__PURE__ */ jsx(ArrowLeft, { className: "h-4 w-4" }),
          /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Previous slide" })
        ]
      }
    );
  }
);
CarouselPrevious.displayName = "CarouselPrevious";
const CarouselNext = React.forwardRef(
  ({ className, variant = "outline", size = "icon", ...props }, ref) => {
    const { orientation, scrollNext, canScrollNext } = useCarousel();
    return /* @__PURE__ */ jsxs(
      Button,
      {
        ref,
        variant,
        size,
        className: cn(
          "absolute h-8 w-8 rounded-full",
          orientation === "horizontal" ? "-right-12 top-1/2 -translate-y-1/2" : "-bottom-12 left-1/2 -translate-x-1/2 rotate-90",
          className
        ),
        disabled: !canScrollNext,
        onClick: scrollNext,
        ...props,
        children: [
          /* @__PURE__ */ jsx(ArrowRight, { className: "h-4 w-4" }),
          /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Next slide" })
        ]
      }
    );
  }
);
CarouselNext.displayName = "CarouselNext";
function MealPlate({
  meal,
  active,
  onClick,
  priority
}) {
  return /* @__PURE__ */ jsx(
    "div",
    {
      className: `w-full max-w-[min(85vw,480px)] shrink-0 transition-all duration-700 ${active ? "opacity-100" : "opacity-90"}`,
      children: /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick,
          className: "group block w-full cursor-pointer focus:outline-none",
          "aria-label": `View ${meal.title}`,
          children: [
            /* @__PURE__ */ jsx("div", { className: "aspect-square w-full rounded-full bg-surface ring-1 ring-hairline overflow-hidden shadow-plate animate-plate-in", children: /* @__PURE__ */ jsx(
              "img",
              {
                src: meal.image,
                alt: meal.title,
                width: 1024,
                height: 1024,
                loading: priority ? "eager" : "lazy",
                className: "w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04] group-hover:rotate-1"
              }
            ) }),
            /* @__PURE__ */ jsxs("div", { className: "mt-8 text-center animate-fade-up", children: [
              /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground", children: meal.dateLabel }),
              /* @__PURE__ */ jsx("p", { className: "text-lg font-medium mt-1", children: meal.day === "today" ? `$${meal.price.toFixed(2)}` : meal.title.split(" with ")[0] })
            ] })
          ]
        }
      )
    }
  );
}
function MealCarousel({ meals: meals2, activeIdx, onActiveChange, onMealClick }) {
  const [api, setApi] = useState();
  const onSelect = useCallback(() => {
    if (!api) return;
    onActiveChange(api.selectedScrollSnap());
  }, [api, onActiveChange]);
  useEffect(() => {
    if (!api) return;
    onSelect();
    api.on("reInit", onSelect);
    api.on("select", onSelect);
    return () => {
      api.off("reInit", onSelect);
      api.off("select", onSelect);
    };
  }, [api, onSelect]);
  useEffect(() => {
    if (!api || api.selectedScrollSnap() === activeIdx) return;
    api.scrollTo(activeIdx);
  }, [api, activeIdx]);
  const goTo = (idx) => {
    api?.scrollTo(idx);
    onActiveChange(idx);
  };
  return /* @__PURE__ */ jsxs("div", { className: "w-full", children: [
    /* @__PURE__ */ jsxs(
      Carousel,
      {
        setApi,
        opts: { align: "center", loop: false, dragFree: false },
        className: "w-full",
        children: [
          /* @__PURE__ */ jsx(CarouselContent, { className: "ml-0", children: meals2.map((m, i) => /* @__PURE__ */ jsx(CarouselItem, { className: "basis-full pl-0", children: /* @__PURE__ */ jsx("div", { className: "flex justify-center px-4", children: /* @__PURE__ */ jsx(
            MealPlate,
            {
              meal: m,
              active: i === activeIdx,
              priority: i === 0,
              onClick: () => onMealClick(m)
            }
          ) }) }, m.id)) }),
          /* @__PURE__ */ jsx(
            CarouselPrevious,
            {
              variant: "outline",
              className: "left-1 sm:left-3 size-10 border-hairline bg-background/90 backdrop-blur-sm shadow-sm disabled:opacity-30"
            }
          ),
          /* @__PURE__ */ jsx(
            CarouselNext,
            {
              variant: "outline",
              className: "right-1 sm:right-3 size-10 border-hairline bg-background/90 backdrop-blur-sm shadow-sm disabled:opacity-30"
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ jsx("div", { className: "flex justify-center gap-2 mt-6", children: meals2.map((m, i) => /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        "aria-label": `View ${m.dayLabel}`,
        onClick: () => goTo(i),
        className: `h-1 rounded-full transition-all duration-500 ${i === activeIdx ? "w-8 bg-foreground" : "w-2 bg-foreground/15 hover:bg-foreground/30"}`
      },
      m.id
    )) })
  ] });
}
const Dialog = SheetPrimitive.Root;
const DialogPortal = SheetPrimitive.Portal;
const DialogOverlay = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SheetPrimitive.Overlay,
  {
    ref,
    className: cn(
      "fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    ),
    ...props
  }
));
DialogOverlay.displayName = SheetPrimitive.Overlay.displayName;
const DialogContent = React.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxs(DialogPortal, { children: [
  /* @__PURE__ */ jsx(DialogOverlay, {}),
  /* @__PURE__ */ jsxs(
    SheetPrimitive.Content,
    {
      ref,
      className: cn(
        "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 sm:rounded-lg",
        className
      ),
      ...props,
      children: [
        children,
        /* @__PURE__ */ jsxs(SheetPrimitive.Close, { className: "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background cursor-pointer transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground", children: [
          /* @__PURE__ */ jsx(X, { className: "h-4 w-4" }),
          /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Close" })
        ] })
      ]
    }
  )
] }));
DialogContent.displayName = SheetPrimitive.Content.displayName;
const DialogTitle = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SheetPrimitive.Title,
  {
    ref,
    className: cn("text-lg font-semibold leading-none tracking-tight", className),
    ...props
  }
));
DialogTitle.displayName = SheetPrimitive.Title.displayName;
const DialogDescription = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SheetPrimitive.Description,
  {
    ref,
    className: cn("text-sm text-muted-foreground", className),
    ...props
  }
));
DialogDescription.displayName = SheetPrimitive.Description.displayName;
function MealModal({
  meal,
  open,
  onOpenChange,
  onReserve
}) {
  if (!meal) return null;
  return /* @__PURE__ */ jsx(Dialog, { open, onOpenChange, children: /* @__PURE__ */ jsx(DialogContent, { className: "max-w-3xl p-0 overflow-hidden bg-card border-hairline", children: /* @__PURE__ */ jsxs("div", { className: "grid md:grid-cols-2", children: [
    /* @__PURE__ */ jsx("div", { className: "aspect-square bg-surface", children: /* @__PURE__ */ jsx(
      "img",
      {
        src: meal.image,
        alt: meal.title,
        width: 1024,
        height: 1024,
        className: "w-full h-full object-cover"
      }
    ) }),
    /* @__PURE__ */ jsxs("div", { className: "p-8 md:p-10 flex flex-col", children: [
      /* @__PURE__ */ jsxs("p", { className: "text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground mb-3", children: [
        meal.dayLabel,
        " • ",
        meal.dateLabel
      ] }),
      /* @__PURE__ */ jsx(DialogTitle, { className: "font-display text-2xl font-medium tracking-tight text-balance leading-snug", children: meal.title }),
      /* @__PURE__ */ jsx(DialogDescription, { className: "mt-4 text-muted-foreground leading-relaxed text-pretty", children: meal.longDescription }),
      /* @__PURE__ */ jsxs("div", { className: "mt-6 space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex gap-4 pb-3 border-b border-hairline", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium uppercase tracking-wider text-muted-foreground w-24 shrink-0 pt-0.5", children: "Ingredients" }),
          /* @__PURE__ */ jsx("span", { className: "text-sm text-foreground/80", children: meal.ingredients.join(", ") })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex gap-4 pb-3 border-b border-hairline", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium uppercase tracking-wider text-muted-foreground w-24 shrink-0 pt-0.5", children: "Allergens" }),
          /* @__PURE__ */ jsx("span", { className: "text-sm text-foreground/80", children: meal.allergens.join(", ") })
        ] }),
        meal.rating && /* @__PURE__ */ jsxs("div", { className: "flex gap-4 pt-1", children: [
          /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium uppercase tracking-wider text-muted-foreground w-24 shrink-0 pt-0.5", children: "Rating" }),
          /* @__PURE__ */ jsxs("span", { className: "text-sm text-foreground/80 inline-flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsx(Star, { className: "size-3.5 fill-foreground stroke-none" }),
            meal.rating.score,
            " · ",
            meal.rating.count,
            " guests"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "mt-auto pt-8 flex items-end justify-between", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "text-[11px] uppercase tracking-widest text-muted-foreground", children: "Plate" }),
          /* @__PURE__ */ jsxs("p", { className: "font-display text-2xl font-medium", children: [
            "$",
            meal.price.toFixed(2)
          ] })
        ] }),
        /* @__PURE__ */ jsx(
          "button",
          {
            onClick: () => onReserve(meal),
            className: "px-6 py-3 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity",
            children: "Reserve this plate"
          }
        )
      ] })
    ] })
  ] }) }) });
}
const feedbackSchema = z.object({
  rating: z.number().min(1, "Tap a star to rate your meal.").max(5),
  phone: z.string().trim().min(7, "Please enter a valid phone number.").max(20, "Phone number is too long.").regex(/^[+0-9 ()-]+$/, "Phone number contains invalid characters."),
  note: z.string().trim().max(500, "Please keep notes under 500 characters.").optional()
});
const STORAGE_KEY = "tt.feedback.records";
function storeFeedback(record) {
  if (typeof window === "undefined") return;
  try {
    const prev = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    const next = Array.isArray(prev) ? [...prev, record] : [record];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
  }
}
function FeedbackBlock() {
  const [rating, setRating] = useState(0);
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    const parsed = feedbackSchema.safeParse({ rating, phone, note });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please review your feedback.");
      return;
    }
    storeFeedback({ ...parsed.data, submittedAt: (/* @__PURE__ */ new Date()).toISOString() });
    setSent(true);
  };
  return /* @__PURE__ */ jsx("section", { id: "feedback", className: "px-6 py-24 border-t border-hairline", children: /* @__PURE__ */ jsxs("div", { className: "max-w-screen-xl mx-auto grid md:grid-cols-2 gap-16 items-start", children: [
    /* @__PURE__ */ jsxs("div", { children: [
      /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4", children: "Refine Tomorrow" }),
      /* @__PURE__ */ jsx("h2", { className: "font-display text-3xl md:text-4xl font-medium tracking-tight text-balance", children: "How was today's plate?" }),
      /* @__PURE__ */ jsx("p", { className: "text-muted-foreground mt-4 leading-relaxed max-w-[42ch]", children: "Each rating shapes the next day's service. Leave a phone number so the chef can follow up if anything wasn't perfect." })
    ] }),
    sent ? /* @__PURE__ */ jsxs("div", { className: "rounded-2xl border border-hairline bg-surface p-8", children: [
      /* @__PURE__ */ jsx("p", { className: "font-display text-xl", children: "Thank you." }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground mt-2", children: "Your taste is on the record. We may reach out on the number you shared." })
    ] }) : /* @__PURE__ */ jsxs("form", { onSubmit: submit, className: "space-y-6", children: [
      /* @__PURE__ */ jsx("div", { className: "flex gap-2", children: [1, 2, 3, 4, 5].map((n) => /* @__PURE__ */ jsx(
        "button",
        {
          type: "button",
          onClick: () => setRating(n),
          className: "p-2 -m-2 transition-transform hover:scale-110",
          "aria-label": `Rate ${n} stars`,
          children: /* @__PURE__ */ jsx(
            Star,
            {
              className: `size-7 transition-colors ${n <= rating ? "fill-foreground stroke-foreground" : "stroke-foreground/30"}`
            }
          )
        },
        n
      )) }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsx("label", { className: "text-[11px] font-medium uppercase tracking-widest text-muted-foreground", children: "Phone (WhatsApp)" }),
        /* @__PURE__ */ jsx(
          "input",
          {
            value: phone,
            onChange: (e) => setPhone(e.target.value),
            placeholder: "+256 ...",
            inputMode: "tel",
            maxLength: 20,
            className: "w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow"
          }
        )
      ] }),
      /* @__PURE__ */ jsx(
        "textarea",
        {
          value: note,
          onChange: (e) => setNote(e.target.value),
          placeholder: "A note for the kitchen (optional)",
          rows: 4,
          maxLength: 500,
          className: "w-full p-4 rounded-xl ring-1 ring-hairline bg-surface text-sm focus:ring-foreground focus:outline-none transition-shadow resize-none"
        }
      ),
      /* @__PURE__ */ jsx(
        "button",
        {
          type: "submit",
          className: "px-6 py-3 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:opacity-90 transition-opacity",
          children: "Send feedback"
        }
      )
    ] })
  ] }) });
}
function Index() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [modalMeal, setModalMeal] = useState(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState("daily");
  const [initialMealId, setInitialMealId] = useState(meals[0].id);
  const today = meals[0];
  const openOrder = (mealId) => {
    setInitialMealId(mealId);
    setSheetMode("daily");
    setSheetOpen(true);
    setModalMeal(null);
  };
  const openCatering = () => {
    setSheetMode("catering");
    setSheetOpen(true);
  };
  return /* @__PURE__ */ jsxs("div", { id: "top", className: "min-h-screen bg-background text-foreground", children: [
    /* @__PURE__ */ jsx(SiteNav, { onReserve: () => openOrder(today.id) }),
    /* @__PURE__ */ jsxs("main", { className: "pt-24", children: [
      /* @__PURE__ */ jsx("section", { className: "px-6 pt-12 pb-20", children: /* @__PURE__ */ jsxs("div", { className: "max-w-screen-xl mx-auto flex flex-col items-center", children: [
        /* @__PURE__ */ jsxs("div", { className: "text-center mb-14 animate-fade-up", children: [
          /* @__PURE__ */ jsx("p", { className: "text-xs font-medium uppercase tracking-[0.25em] text-muted-foreground mb-4", children: "Today's Service" }),
          /* @__PURE__ */ jsx("h1", { className: "font-display text-4xl md:text-5xl lg:text-6xl font-medium tracking-tight text-balance leading-[1.05] max-w-[22ch] mx-auto", children: today.title }),
          today.popular && /* @__PURE__ */ jsxs("div", { className: "mt-6 inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-widest text-muted-foreground", children: [
            /* @__PURE__ */ jsx("span", { className: "size-1.5 rounded-full bg-emerald-500" }),
            /* @__PURE__ */ jsx(Star, { className: "size-3 fill-foreground stroke-none" }),
            "Most Popular This Week · ",
            today.rating?.score,
            "/5"
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "w-full max-w-3xl mx-auto relative", children: [
          /* @__PURE__ */ jsx(MealCarousel, { meals, activeIdx, onActiveChange: setActiveIdx, onMealClick: setModalMeal }),
          /* @__PURE__ */ jsx("p", { className: "text-center text-[11px] text-muted-foreground mt-4 uppercase tracking-widest", children: "Swipe or use arrows — meals through Friday" }),
          /* @__PURE__ */ jsxs("div", { className: "mt-10 flex flex-col sm:flex-row items-center justify-center gap-3", children: [
            /* @__PURE__ */ jsxs("button", { onClick: () => openOrder(meals[activeIdx].id), className: "px-7 py-3.5 bg-primary text-primary-foreground rounded-full text-sm font-medium hover:opacity-90 transition-opacity", children: [
              "Reserve ",
              meals[activeIdx].dayLabel.split(" · ").pop(),
              " — $",
              meals[activeIdx].price.toFixed(2)
            ] }),
            /* @__PURE__ */ jsx("button", { onClick: () => setModalMeal(meals[activeIdx]), className: "px-7 py-3.5 rounded-full ring-1 ring-hairline text-sm font-medium hover:ring-foreground/20 transition-all", children: "View ingredients" })
          ] })
        ] })
      ] }) }),
      /* @__PURE__ */ jsx("section", { className: "px-6 py-20 border-t border-hairline", children: /* @__PURE__ */ jsxs("div", { className: "max-w-screen-xl mx-auto grid md:grid-cols-[1fr_auto] gap-10 items-end", children: [
        /* @__PURE__ */ jsxs("div", { className: "max-w-[52ch]", children: [
          /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4", children: "Outside Catering" }),
          /* @__PURE__ */ jsx("h2", { className: "font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight", children: "Hosting more than yourself? We cater offices, launches, and private dinners." }),
          /* @__PURE__ */ jsx("p", { className: "text-muted-foreground leading-relaxed mt-5 max-w-[48ch]", children: "Tight, considered menus for 5 to 500 guests. The kitchen brings the dish — and finishes it in your room." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex gap-3", children: [
          /* @__PURE__ */ jsxs("button", { onClick: openCatering, className: "px-7 py-3.5 bg-primary text-primary-foreground rounded-full text-sm font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-2", children: [
            "Catering enquiry",
            /* @__PURE__ */ jsx(ArrowRight, { className: "size-4" })
          ] }),
          /* @__PURE__ */ jsx(Link, { to: "/catering", className: "px-7 py-3.5 rounded-full ring-1 ring-hairline text-sm font-medium hover:ring-foreground/20 transition-all", children: "Learn more" })
        ] })
      ] }) }),
      /* @__PURE__ */ jsx("section", { id: "concept", className: "bg-surface/70 border-y border-hairline", children: /* @__PURE__ */ jsxs("div", { className: "max-w-screen-xl mx-auto px-6 py-28", children: [
        /* @__PURE__ */ jsxs("div", { className: "max-w-[52ch] mb-20", children: [
          /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4", children: "The Philosophy" }),
          /* @__PURE__ */ jsx("h2", { className: "font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight", children: "Choice is a luxury. Quality is a necessity." }),
          /* @__PURE__ */ jsx("p", { className: "text-muted-foreground leading-relaxed text-pretty mt-6", children: "By focusing our entire kitchen on a single dish every day, we achieve a level of precision and freshness that traditional menus cannot match. Quiet, intentional dining — delivered to your door." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid md:grid-cols-3 gap-12", children: [
          /* @__PURE__ */ jsx(Pillar, { icon: /* @__PURE__ */ jsx(Clock, { className: "size-4" }), title: "Daily Ritual", body: "New menu revealed at 6:00 PM every evening for the following day's service." }),
          /* @__PURE__ */ jsx(Pillar, { icon: /* @__PURE__ */ jsx(Leaf, { className: "size-4" }), title: "Local Focus", body: "Ingredients sourced exclusively from regenerative farms within a 50km radius." }),
          /* @__PURE__ */ jsx(Pillar, { icon: /* @__PURE__ */ jsx(Recycle, { className: "size-4" }), title: "Circular Design", body: "Every delivery arrives in compostable housing designed to minimise our footprint." })
        ] })
      ] }) }),
      /* @__PURE__ */ jsx(FeedbackBlock, {}),
      /* @__PURE__ */ jsx("section", { id: "journal", className: "px-6 py-24 border-t border-hairline bg-surface/40", children: /* @__PURE__ */ jsxs("div", { className: "max-w-screen-xl mx-auto", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-end justify-between gap-6 mb-12", children: [
          /* @__PURE__ */ jsxs("div", { children: [
            /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4", children: "From the Journal" }),
            /* @__PURE__ */ jsx("h2", { className: "font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight max-w-[28ch]", children: "Notes on catering, office lunch, and quiet meals." })
          ] }),
          /* @__PURE__ */ jsxs(Link, { to: "/blog", className: "hidden md:inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors", children: [
            "All entries",
            /* @__PURE__ */ jsx(ArrowRight, { className: "size-4" })
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "grid md:grid-cols-3 gap-8", children: posts.map((p) => /* @__PURE__ */ jsxs(Link, { to: "/blog/$slug", params: {
          slug: p.slug
        }, className: "group block rounded-2xl bg-card ring-1 ring-hairline p-7 hover:ring-foreground/20 transition-all", children: [
          /* @__PURE__ */ jsxs("p", { className: "text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground", children: [
            p.topic,
            " · ",
            p.readMinutes,
            " min"
          ] }),
          /* @__PURE__ */ jsx("h3", { className: "font-display text-xl font-medium tracking-tight mt-3 group-hover:underline underline-offset-4 decoration-foreground/30", children: p.title }),
          /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground leading-relaxed mt-3 line-clamp-3", children: p.excerpt })
        ] }, p.slug)) })
      ] }) }),
      /* @__PURE__ */ jsx("section", { id: "contact", className: "px-6 py-24 border-t border-hairline", children: /* @__PURE__ */ jsxs("div", { className: "max-w-screen-xl mx-auto grid md:grid-cols-2 gap-16", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4", children: "Special Orders" }),
          /* @__PURE__ */ jsx("h2", { className: "font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight", children: "For anything outside the daily plate, call the kitchen directly." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
          /* @__PURE__ */ jsx(ContactRow, { k: "Kitchen Line", v: "+256 700 000 000" }),
          /* @__PURE__ */ jsx(ContactRow, { k: "WhatsApp", v: "+256 700 000 000" }),
          /* @__PURE__ */ jsx(ContactRow, { k: "Hours", v: "Tue – Sun · 10:00 – 21:00" }),
          /* @__PURE__ */ jsx(ContactRow, { k: "Address", v: "14 Acacia Avenue, Kololo, Kampala" })
        ] })
      ] }) })
    ] }),
    /* @__PURE__ */ jsxs("footer", { className: "border-t border-hairline px-6 py-14", children: [
      /* @__PURE__ */ jsxs("div", { className: "max-w-screen-xl mx-auto flex flex-col md:flex-row justify-between items-start gap-10", children: [
        /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
          /* @__PURE__ */ jsx("span", { className: "font-display font-semibold tracking-tight text-lg", children: "Table Theory" }),
          /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground max-w-[32ch]", children: "A fixed-meal delivery experience curated for the intentional diner." })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-16 sm:gap-24", children: [
          /* @__PURE__ */ jsx(FooterCol, { title: "Connect", items: [{
            label: "Instagram",
            href: "#"
          }, {
            label: "WhatsApp",
            href: "#"
          }] }),
          /* @__PURE__ */ jsx(FooterCol, { title: "Legal", items: [{
            label: "Privacy",
            href: "#"
          }, {
            label: "Terms",
            href: "#"
          }, {
            label: "Team portal",
            href: "/portal"
          }] })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "max-w-screen-xl mx-auto mt-12 pt-6 border-t border-hairline flex justify-between items-center text-[10px] text-muted-foreground uppercase tracking-widest", children: [
        /* @__PURE__ */ jsx("p", { children: "© 2026 Table Theory" }),
        /* @__PURE__ */ jsx("p", { children: "Served Daily" })
      ] })
    ] }),
    /* @__PURE__ */ jsx(MealModal, { meal: modalMeal, open: !!modalMeal, onOpenChange: (o) => !o && setModalMeal(null), onReserve: (m) => openOrder(m.id) }),
    /* @__PURE__ */ jsx(OrderSheet, { open: sheetOpen, onOpenChange: setSheetOpen, initialMealId, initialMode: sheetMode }),
    /* @__PURE__ */ jsx(Toaster, { position: "top-center" })
  ] });
}
function Pillar({
  icon,
  title,
  body
}) {
  return /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
    /* @__PURE__ */ jsx("div", { className: "size-10 bg-card ring-1 ring-hairline rounded-full flex items-center justify-center text-foreground/70", children: icon }),
    /* @__PURE__ */ jsx("h4", { className: "font-medium", children: title }),
    /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground leading-relaxed", children: body })
  ] });
}
function ContactRow({
  k,
  v
}) {
  return /* @__PURE__ */ jsxs("div", { className: "flex items-baseline gap-6 pb-4 border-b border-hairline", children: [
    /* @__PURE__ */ jsx("span", { className: "text-[11px] font-medium uppercase tracking-widest text-muted-foreground w-28 shrink-0", children: k }),
    /* @__PURE__ */ jsx("span", { className: "text-sm text-foreground/90", children: v })
  ] });
}
function FooterCol({
  title,
  items
}) {
  return /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
    /* @__PURE__ */ jsx("h5", { className: "text-[10px] font-semibold uppercase tracking-widest text-muted-foreground", children: title }),
    /* @__PURE__ */ jsx("ul", { className: "text-sm space-y-2 text-foreground/80", children: items.map((it) => /* @__PURE__ */ jsx("li", { children: /* @__PURE__ */ jsx("a", { href: it.href, className: "hover:text-foreground transition-colors", children: it.label }) }, it.label)) })
  ] });
}
export {
  Index as component
};
