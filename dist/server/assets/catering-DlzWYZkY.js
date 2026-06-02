import { jsxs, jsx } from "react/jsx-runtime";
import { Link } from "@tanstack/react-router";
import { S as SiteNav, O as OrderSheet, T as Toaster } from "./order-sheet-BTjkCbek.js";
import { useState } from "react";
import { ArrowRight, ChefHat, Sparkles, ListChecks, Users, CalendarDays } from "lucide-react";
import "sonner";
import "@radix-ui/react-dialog";
import "class-variance-authority";
import "./meals-CXwz3GYz.js";
import "clsx";
import "tailwind-merge";
import "zod";
const cateringHero = "/assets/catering-hero-B_nsEnC3.jpg";
function CateringPage() {
  const [sheetOpen, setSheetOpen] = useState(false);
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen bg-background text-foreground", children: [
    /* @__PURE__ */ jsx(SiteNav, { onReserve: () => setSheetOpen(true) }),
    /* @__PURE__ */ jsxs("main", { className: "pt-24", children: [
      /* @__PURE__ */ jsx("section", { className: "px-6 pt-12 pb-20", children: /* @__PURE__ */ jsxs("div", { className: "max-w-screen-xl mx-auto grid md:grid-cols-2 gap-12 lg:gap-20 items-center", children: [
        /* @__PURE__ */ jsxs("div", { className: "animate-fade-up", children: [
          /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium uppercase tracking-[0.25em] text-muted-foreground mb-4", children: "Outside Catering" }),
          /* @__PURE__ */ jsx("h1", { className: "font-display text-4xl md:text-5xl lg:text-6xl font-medium tracking-tight text-balance leading-[1.05]", children: "The kitchen, brought to your gathering." }),
          /* @__PURE__ */ jsx("p", { className: "text-muted-foreground leading-relaxed text-pretty mt-6 max-w-[44ch]", children: "For offices, launches, and private dinners across Kampala. We design a short, considered menu, finish hot elements on-site, and serve food that tastes the way the chef intended — not the way the road tested it." }),
          /* @__PURE__ */ jsxs("div", { className: "mt-8 flex flex-col sm:flex-row gap-3", children: [
            /* @__PURE__ */ jsxs("button", { onClick: () => setSheetOpen(true), className: "px-7 py-3.5 bg-primary text-primary-foreground rounded-full text-sm font-medium hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2", children: [
              "Send catering enquiry",
              /* @__PURE__ */ jsx(ArrowRight, { className: "size-4" })
            ] }),
            /* @__PURE__ */ jsx(Link, { to: "/blog/$slug", params: {
              slug: "outside-catering-done-properly"
            }, className: "px-7 py-3.5 rounded-full ring-1 ring-hairline text-sm font-medium hover:ring-foreground/20 transition-all inline-flex items-center justify-center", children: "Read our catering notes" })
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "aspect-[4/3] rounded-3xl overflow-hidden ring-1 ring-hairline shadow-plate", children: /* @__PURE__ */ jsx("img", { src: cateringHero, alt: "Minimalist office catering spread", width: 1600, height: 1024, className: "w-full h-full object-cover" }) })
      ] }) }),
      /* @__PURE__ */ jsx("section", { className: "bg-surface/70 border-y border-hairline", children: /* @__PURE__ */ jsxs("div", { className: "max-w-screen-xl mx-auto px-6 py-24 grid md:grid-cols-3 gap-12", children: [
        /* @__PURE__ */ jsx(Pillar, { icon: /* @__PURE__ */ jsx(ChefHat, { className: "size-4" }), title: "Tight, considered menus", body: "We propose one or two anchor dishes built around what the season is doing best — never a sprawling buffet." }),
        /* @__PURE__ */ jsx(Pillar, { icon: /* @__PURE__ */ jsx(Sparkles, { className: "size-4" }), title: "Finished on-site", body: "Hot elements are seared, glazed, and plated in the final minutes before service, the way they would be in our kitchen." }),
        /* @__PURE__ */ jsx(Pillar, { icon: /* @__PURE__ */ jsx(ListChecks, { className: "size-4" }), title: "One quote, no surprises", body: "A single per-guest rate covers food, service-ware, and delivery. No spreadsheets, no service fees in the fine print." })
      ] }) }),
      /* @__PURE__ */ jsx("section", { className: "px-6 py-24", children: /* @__PURE__ */ jsxs("div", { className: "max-w-screen-xl mx-auto grid md:grid-cols-2 gap-16", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4", children: "What we cater" }),
          /* @__PURE__ */ jsx("h2", { className: "font-display text-3xl md:text-4xl font-medium tracking-tight text-balance leading-tight", children: "Office lunches. Launches. Private dinners." }),
          /* @__PURE__ */ jsx("p", { className: "text-muted-foreground leading-relaxed mt-6 max-w-[44ch]", children: "If your team needs a dependable weekly lunch, or your gathering deserves food people will actually talk about, we'd love to cook for you." })
        ] }),
        /* @__PURE__ */ jsxs("ul", { className: "space-y-5", children: [
          /* @__PURE__ */ jsx(Spec, { icon: /* @__PURE__ */ jsx(Users, { className: "size-4" }), k: "Group size", v: "5 – 500 guests" }),
          /* @__PURE__ */ jsx(Spec, { icon: /* @__PURE__ */ jsx(CalendarDays, { className: "size-4" }), k: "Lead time", v: "48 hours minimum" }),
          /* @__PURE__ */ jsx(Spec, { icon: /* @__PURE__ */ jsx(ChefHat, { className: "size-4" }), k: "Service style", v: "Plated, family-style, or grazing" }),
          /* @__PURE__ */ jsx(Spec, { icon: /* @__PURE__ */ jsx(Sparkles, { className: "size-4" }), k: "Dietary", v: "Vegetarian, vegan, gluten-free on request" })
        ] })
      ] }) })
    ] }),
    /* @__PURE__ */ jsx(Footer, {}),
    /* @__PURE__ */ jsx(OrderSheet, { open: sheetOpen, onOpenChange: setSheetOpen, initialMode: "catering" }),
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
    /* @__PURE__ */ jsx("h3", { className: "font-medium", children: title }),
    /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground leading-relaxed", children: body })
  ] });
}
function Spec({
  icon,
  k,
  v
}) {
  return /* @__PURE__ */ jsxs("li", { className: "flex items-center gap-5 pb-5 border-b border-hairline", children: [
    /* @__PURE__ */ jsx("span", { className: "size-9 rounded-full ring-1 ring-hairline flex items-center justify-center text-foreground/70", children: icon }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1", children: [
      /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium uppercase tracking-widest text-muted-foreground", children: k }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-foreground/90 mt-1", children: v })
    ] })
  ] });
}
function Footer() {
  return /* @__PURE__ */ jsx("footer", { className: "border-t border-hairline px-6 py-14 mt-12", children: /* @__PURE__ */ jsx("div", { className: "max-w-screen-xl mx-auto text-[10px] text-muted-foreground uppercase tracking-widest", children: "© 2026 Table Theory · Served Daily" }) });
}
export {
  CateringPage as component
};
