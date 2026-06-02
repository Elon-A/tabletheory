import { jsxs, jsx } from "react/jsx-runtime";
import { Link } from "@tanstack/react-router";
import { P as PortalShell, S as StatCard } from "./portal-shell-BvT_-mX5.js";
import { m as mockOrders, s as salesByDay, r as retentionStats } from "./admin-data-VMVAsrzv.js";
import { ArrowRight } from "lucide-react";
import { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar } from "recharts";
import "./router-CCuGEN4w.js";
import "@tanstack/react-query";
import "react";
import "./meals-CXwz3GYz.js";
import "clsx";
import "tailwind-merge";
function AdminDashboard() {
  const pending = mockOrders.filter((o) => o.status === "pending").length;
  const todayRevenue = salesByDay[1]?.revenue ?? 0;
  return /* @__PURE__ */ jsxs(PortalShell, { role: "admin", title: "Dashboard", children: [
    /* @__PURE__ */ jsx("div", { className: "flex flex-wrap items-center gap-3 mb-8", children: /* @__PURE__ */ jsxs("span", { className: `inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest px-3 py-1 rounded-full ring-1 ${"ring-emerald-500/30 text-emerald-700 dark:text-emerald-400"}`, children: [
      /* @__PURE__ */ jsx("span", { className: `size-1.5 rounded-full ${"bg-emerald-500"}` }),
      "Accepting orders"
    ] }) }),
    /* @__PURE__ */ jsxs("div", { className: "grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10", children: [
      /* @__PURE__ */ jsx(StatCard, { label: "Today's revenue", value: `$${todayRevenue}`, hint: "Tuesday service" }),
      /* @__PURE__ */ jsx(StatCard, { label: "Pending orders", value: pending }),
      /* @__PURE__ */ jsx(StatCard, { label: "New customers (week)", value: retentionStats.newCustomers }),
      /* @__PURE__ */ jsx(StatCard, { label: "Repeat rate", value: `${retentionStats.repeatRate}%` })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "grid lg:grid-cols-[1fr_280px] gap-8", children: [
      /* @__PURE__ */ jsxs("div", { className: "rounded-2xl bg-card ring-1 ring-hairline p-6", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-medium mb-6", children: "Weekly sales" }),
        /* @__PURE__ */ jsx("div", { className: "h-64", children: /* @__PURE__ */ jsx(ResponsiveContainer, { width: "100%", height: "100%", children: /* @__PURE__ */ jsxs(BarChart, { data: salesByDay, children: [
          /* @__PURE__ */ jsx(CartesianGrid, { strokeDasharray: "3 3", className: "stroke-hairline" }),
          /* @__PURE__ */ jsx(XAxis, { dataKey: "day", tick: {
            fontSize: 12
          } }),
          /* @__PURE__ */ jsx(YAxis, { tick: {
            fontSize: 12
          } }),
          /* @__PURE__ */ jsx(Tooltip, {}),
          /* @__PURE__ */ jsx(Bar, { dataKey: "revenue", fill: "currentColor", className: "text-foreground", radius: [4, 4, 0, 0] })
        ] }) }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
        /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-medium", children: "Quick links" }),
        [{
          to: "/admin/orders",
          label: "Manage orders"
        }, {
          to: "/admin/meals",
          label: "Upload today's meal"
        }, {
          to: "/admin/analytics",
          label: "View analytics"
        }].map((link) => /* @__PURE__ */ jsxs(Link, { to: link.to, className: "flex items-center justify-between rounded-xl ring-1 ring-hairline px-4 py-3 text-sm font-medium hover:ring-foreground/20 transition-all", children: [
          link.label,
          /* @__PURE__ */ jsx(ArrowRight, { className: "size-4 text-muted-foreground" })
        ] }, link.to))
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: "mt-10", children: [
      /* @__PURE__ */ jsx("h2", { className: "font-display text-lg font-medium mb-4", children: "Recent orders" }),
      /* @__PURE__ */ jsx("div", { className: "rounded-2xl ring-1 ring-hairline overflow-hidden", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-sm", children: [
        /* @__PURE__ */ jsx("thead", { className: "bg-surface/80 text-left text-[10px] uppercase tracking-widest text-muted-foreground", children: /* @__PURE__ */ jsxs("tr", { children: [
          /* @__PURE__ */ jsx("th", { className: "px-4 py-3 font-medium", children: "Order" }),
          /* @__PURE__ */ jsx("th", { className: "px-4 py-3 font-medium hidden sm:table-cell", children: "Customer" }),
          /* @__PURE__ */ jsx("th", { className: "px-4 py-3 font-medium", children: "Status" }),
          /* @__PURE__ */ jsx("th", { className: "px-4 py-3 font-medium text-right", children: "Total" })
        ] }) }),
        /* @__PURE__ */ jsx("tbody", { children: mockOrders.slice(0, 4).map((o) => /* @__PURE__ */ jsxs("tr", { className: "border-t border-hairline", children: [
          /* @__PURE__ */ jsx("td", { className: "px-4 py-3 font-mono text-xs", children: o.orderNo }),
          /* @__PURE__ */ jsx("td", { className: "px-4 py-3 hidden sm:table-cell", children: o.customerName }),
          /* @__PURE__ */ jsx("td", { className: "px-4 py-3 capitalize text-muted-foreground", children: o.status.replace(/_/g, " ") }),
          /* @__PURE__ */ jsxs("td", { className: "px-4 py-3 text-right", children: [
            "$",
            o.total
          ] })
        ] }, o.id)) })
      ] }) })
    ] })
  ] });
}
export {
  AdminDashboard as component
};
