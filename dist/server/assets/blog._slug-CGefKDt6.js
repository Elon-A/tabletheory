import { jsxs, jsx } from "react/jsx-runtime";
import { Link } from "@tanstack/react-router";
import { S as SiteNav, O as OrderSheet, T as Toaster } from "./order-sheet-BTjkCbek.js";
import { R as Route, p as posts } from "./router-CCuGEN4w.js";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import "sonner";
import "@radix-ui/react-dialog";
import "class-variance-authority";
import "./meals-CXwz3GYz.js";
import "clsx";
import "tailwind-merge";
import "zod";
import "@tanstack/react-query";
function PostPage() {
  const post = Route.useLoaderData();
  const [sheetOpen, setSheetOpen] = useState(false);
  const others = posts.filter((p) => p.slug !== post.slug).slice(0, 2);
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen bg-background text-foreground", children: [
    /* @__PURE__ */ jsx(SiteNav, { onReserve: () => setSheetOpen(true) }),
    /* @__PURE__ */ jsx("main", { className: "pt-24", children: /* @__PURE__ */ jsx("article", { className: "px-6 pt-12 pb-20", children: /* @__PURE__ */ jsxs("div", { className: "max-w-2xl mx-auto", children: [
      /* @__PURE__ */ jsxs(Link, { to: "/blog", className: "inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors", children: [
        /* @__PURE__ */ jsx(ArrowLeft, { className: "size-3" }),
        "Journal"
      ] }),
      /* @__PURE__ */ jsxs("p", { className: "text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mt-10", children: [
        post.topic,
        " · ",
        post.readMinutes,
        " min read · ",
        post.date
      ] }),
      /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl md:text-5xl font-medium tracking-tight text-balance leading-[1.08] mt-4", children: post.title }),
      /* @__PURE__ */ jsx("p", { className: "text-muted-foreground leading-relaxed text-pretty mt-6 text-lg", children: post.excerpt }),
      /* @__PURE__ */ jsx("div", { className: "mt-12 space-y-6 text-foreground/85 leading-[1.75] text-pretty", children: post.body.map((para, i) => /* @__PURE__ */ jsx("p", { children: para }, i)) }),
      /* @__PURE__ */ jsxs("div", { className: "mt-16 pt-10 border-t border-hairline", children: [
        /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium uppercase tracking-widest text-muted-foreground", children: "Continue reading" }),
        /* @__PURE__ */ jsx("ul", { className: "mt-6 space-y-5", children: others.map((p) => /* @__PURE__ */ jsxs("li", { children: [
          /* @__PURE__ */ jsx(Link, { to: "/blog/$slug", params: {
            slug: p.slug
          }, className: "font-display text-xl hover:underline underline-offset-4 decoration-foreground/30", children: p.title }),
          /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground mt-1", children: p.excerpt })
        ] }, p.slug)) })
      ] })
    ] }) }) }),
    /* @__PURE__ */ jsx("footer", { className: "border-t border-hairline px-6 py-14", children: /* @__PURE__ */ jsx("div", { className: "max-w-screen-xl mx-auto text-[10px] text-muted-foreground uppercase tracking-widest", children: "© 2026 Table Theory · Served Daily" }) }),
    /* @__PURE__ */ jsx(OrderSheet, { open: sheetOpen, onOpenChange: setSheetOpen }),
    /* @__PURE__ */ jsx(Toaster, { position: "top-center" })
  ] });
}
export {
  PostPage as component
};
