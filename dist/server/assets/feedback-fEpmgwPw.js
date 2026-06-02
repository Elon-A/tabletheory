import { jsxs, jsx } from "react/jsx-runtime";
import { P as PortalShell } from "./portal-shell-BvT_-mX5.js";
import { d as mockFeedback } from "./admin-data-VMVAsrzv.js";
import { Star } from "lucide-react";
import "@tanstack/react-router";
import "./router-CCuGEN4w.js";
import "@tanstack/react-query";
import "react";
import "./meals-CXwz3GYz.js";
import "clsx";
import "tailwind-merge";
function AdminFeedback() {
  const avg = mockFeedback.reduce((s, f) => s + f.rating, 0) / mockFeedback.length;
  return /* @__PURE__ */ jsxs(PortalShell, { role: "admin", title: "Customer feedback", children: [
    /* @__PURE__ */ jsxs("p", { className: "text-sm text-muted-foreground mb-2", children: [
      "Average rating: ",
      /* @__PURE__ */ jsxs("span", { className: "font-medium text-foreground", children: [
        avg.toFixed(1),
        " / 5"
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "space-y-4 mt-8", children: mockFeedback.map((f) => /* @__PURE__ */ jsxs("div", { className: "rounded-2xl ring-1 ring-hairline bg-card p-5", children: [
      /* @__PURE__ */ jsx("div", { className: "flex items-center gap-1 mb-2", children: Array.from({
        length: 5
      }).map((_, i) => /* @__PURE__ */ jsx(Star, { className: `size-4 ${i < f.rating ? "fill-foreground stroke-none" : "text-muted-foreground/30"}` }, i)) }),
      /* @__PURE__ */ jsx("p", { className: "text-sm leading-relaxed", children: f.comment }),
      /* @__PURE__ */ jsxs("p", { className: "text-xs text-muted-foreground mt-3", children: [
        f.customerName,
        " · ",
        f.mealTitle.split(" with ")[0]
      ] })
    ] }, f.id)) })
  ] });
}
export {
  AdminFeedback as component
};
