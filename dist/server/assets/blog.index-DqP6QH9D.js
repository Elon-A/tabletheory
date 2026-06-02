import { jsxs, jsx } from "react/jsx-runtime";
import { Link } from "@tanstack/react-router";
import { S as SiteNav, O as OrderSheet, T as Toaster } from "./order-sheet-BTjkCbek.js";
import { p as posts } from "./router-CCuGEN4w.js";
import { useState } from "react";
import "sonner";
import "lucide-react";
import "@radix-ui/react-dialog";
import "class-variance-authority";
import "./meals-CXwz3GYz.js";
import "clsx";
import "tailwind-merge";
import "zod";
import "@tanstack/react-query";
function BlogIndex() {
  const [sheetOpen, setSheetOpen] = useState(false);
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen bg-background text-foreground", children: [
    /* @__PURE__ */ jsx(SiteNav, { onReserve: () => setSheetOpen(true) }),
    /* @__PURE__ */ jsxs("main", { className: "pt-24", children: [
      /* @__PURE__ */ jsx("section", { className: "px-6 pt-12 pb-16", children: /* @__PURE__ */ jsxs("div", { className: "max-w-screen-lg mx-auto", children: [
        /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium uppercase tracking-[0.25em] text-muted-foreground mb-4", children: "Journal" }),
        /* @__PURE__ */ jsx("h1", { className: "font-display text-4xl md:text-5xl font-medium tracking-tight text-balance leading-[1.05] max-w-[20ch]", children: "Notes from the kitchen." }),
        /* @__PURE__ */ jsx("p", { className: "text-muted-foreground leading-relaxed mt-6 max-w-[52ch]", children: "Short essays on outside catering, office meal delivery, and why we believe a single, considered plate is the most generous thing a kitchen can offer." })
      ] }) }),
      /* @__PURE__ */ jsx("section", { className: "px-6 pb-28", children: /* @__PURE__ */ jsx("div", { className: "max-w-screen-lg mx-auto divide-y divide-hairline border-y border-hairline", children: posts.map((p) => /* @__PURE__ */ jsxs(Link, { to: "/blog/$slug", params: {
        slug: p.slug
      }, className: "grid md:grid-cols-[1fr_auto] gap-6 py-10 group items-baseline", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsxs("p", { className: "text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground", children: [
            p.topic,
            " · ",
            p.readMinutes,
            " min read"
          ] }),
          /* @__PURE__ */ jsx("h2", { className: "font-display text-2xl md:text-3xl font-medium tracking-tight mt-3 group-hover:underline underline-offset-4 decoration-foreground/30", children: p.title }),
          /* @__PURE__ */ jsx("p", { className: "text-muted-foreground leading-relaxed mt-3 max-w-[60ch]", children: p.excerpt })
        ] }),
        /* @__PURE__ */ jsx("p", { className: "text-[11px] text-muted-foreground uppercase tracking-widest md:text-right", children: p.date })
      ] }, p.slug)) }) })
    ] }),
    /* @__PURE__ */ jsx("footer", { className: "border-t border-hairline px-6 py-14", children: /* @__PURE__ */ jsx("div", { className: "max-w-screen-xl mx-auto text-[10px] text-muted-foreground uppercase tracking-widest", children: "© 2026 Table Theory · Served Daily" }) }),
    /* @__PURE__ */ jsx(OrderSheet, { open: sheetOpen, onOpenChange: setSheetOpen }),
    /* @__PURE__ */ jsx(Toaster, { position: "top-center" })
  ] });
}
export {
  BlogIndex as component
};
