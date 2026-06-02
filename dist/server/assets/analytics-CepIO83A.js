import { jsxs, jsx } from "react/jsx-runtime";
import { P as PortalShell, S as StatCard } from "./portal-shell-BvT_-mX5.js";
import { s as salesByDay, r as retentionStats, p as paymentBreakdown, e as popularMeals } from "./admin-data-VMVAsrzv.js";
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar, PieChart, Pie, Cell } from "recharts";
import "@tanstack/react-router";
import "lucide-react";
import "./router-CCuGEN4w.js";
import "@tanstack/react-query";
import "react";
import "./meals-CXwz3GYz.js";
import "clsx";
import "tailwind-merge";
function AdminAnalytics() {
  const weekTotal = salesByDay.reduce((s, d) => s + d.revenue, 0);
  const weekOrders = salesByDay.reduce((s, d) => s + d.orders, 0);
  return /* @__PURE__ */ jsxs(PortalShell, { role: "admin", title: "Analytics", children: [
    /* @__PURE__ */ jsxs("div", { className: "grid sm:grid-cols-3 gap-4 mb-10", children: [
      /* @__PURE__ */ jsx(StatCard, { label: "Week revenue", value: `$${weekTotal}` }),
      /* @__PURE__ */ jsx(StatCard, { label: "Week orders", value: weekOrders }),
      /* @__PURE__ */ jsx(StatCard, { label: "Retention", value: `${retentionStats.repeatRate}%`, hint: `${retentionStats.returning}% returning · ${retentionStats.newCustomers}% new` })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid lg:grid-cols-2 gap-8", children: [
      /* @__PURE__ */ jsxs("div", { className: "rounded-2xl ring-1 ring-hairline bg-card p-6", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-medium mb-4", children: "Daily sales" }),
        /* @__PURE__ */ jsx("div", { className: "h-56", children: /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(BarChart, { data: salesByDay, children: [
          /* @__PURE__ */ jsx(CartesianGrid, { strokeDasharray: "3 3", className: "stroke-hairline" }),
          /* @__PURE__ */ jsx(XAxis, { dataKey: "day", tick: {
            fontSize: 12
          } }),
          /* @__PURE__ */ jsx(YAxis, { tick: {
            fontSize: 12
          } }),
          /* @__PURE__ */ jsx(Tooltip, {}),
          /* @__PURE__ */ jsx(Bar, { dataKey: "orders", fill: "currentColor", className: "text-foreground", radius: [4, 4, 0, 0] })
        ] }) }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "rounded-2xl ring-1 ring-hairline bg-card p-6", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-medium mb-4", children: "Payment methods" }),
        /* @__PURE__ */ jsx("div", { className: "h-56 flex items-center justify-center", children: /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(PieChart, { children: [
          /* @__PURE__ */ jsx(Pie, { data: paymentBreakdown, dataKey: "value", nameKey: "method", cx: "50%", cy: "50%", innerRadius: 50, outerRadius: 80, children: paymentBreakdown.map((entry, i) => /* @__PURE__ */ jsx(Cell, { fill: i === 0 ? "currentColor" : "oklch(0.5 0.006 60 / 0.4)", className: i === 0 ? "text-foreground" : "" }, entry.method)) }),
          /* @__PURE__ */ jsx(Tooltip, {})
        ] }) }) }),
        /* @__PURE__ */ jsx("ul", { className: "flex justify-center gap-6 text-xs text-muted-foreground mt-2", children: paymentBreakdown.map((p) => /* @__PURE__ */ jsxs("li", { children: [
          p.method,
          ": ",
          p.value,
          "%"
        ] }, p.method)) })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-8 rounded-2xl ring-1 ring-hairline bg-card p-6", children: [
      /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-medium mb-4", children: "Popular meals (all time)" }),
      /* @__PURE__ */ jsx("div", { className: "space-y-3", children: popularMeals.map((m) => /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-4", children: [
        /* @__PURE__ */ jsx("span", { className: "text-sm w-36 shrink-0", children: m.name }),
        /* @__PURE__ */ jsx("div", { className: "flex-1 h-2 rounded-full bg-muted overflow-hidden", children: /* @__PURE__ */ jsx("div", { className: "h-full bg-foreground rounded-full", style: {
          width: `${m.orders / popularMeals[0].orders * 100}%`
        } }) }),
        /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground w-12 text-right", children: m.orders })
      ] }, m.name)) })
    ] })
  ] });
}
export {
  AdminAnalytics as component
};
