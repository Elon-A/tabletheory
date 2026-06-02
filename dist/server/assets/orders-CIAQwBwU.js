import { jsx, jsxs } from "react/jsx-runtime";
import * as React from "react";
import { useState } from "react";
import { P as PortalShell } from "./portal-shell-BvT_-mX5.js";
import { m as mockOrders, o as ordersAcceptingNew } from "./admin-data-VMVAsrzv.js";
import { toast } from "sonner";
import * as SwitchPrimitives from "@radix-ui/react-switch";
import { c as cn } from "./meals-CXwz3GYz.js";
import "@tanstack/react-router";
import "lucide-react";
import "./router-CCuGEN4w.js";
import "@tanstack/react-query";
import "clsx";
import "tailwind-merge";
const Switch = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SwitchPrimitives.Root,
  {
    className: cn(
      "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input",
      className
    ),
    ...props,
    ref,
    children: /* @__PURE__ */ jsx(
      SwitchPrimitives.Thumb,
      {
        className: cn(
          "pointer-events-none block h-4 w-4 rounded-full bg-background shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0"
        )
      }
    )
  }
));
Switch.displayName = SwitchPrimitives.Root.displayName;
const statusOptions = ["pending", "confirmed", "out_for_delivery", "delivered", "cancelled"];
function AdminOrders() {
  const [orders, setOrders] = useState(mockOrders);
  const [accepting, setAccepting] = useState(ordersAcceptingNew);
  const [filter, setFilter] = useState("all");
  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);
  const updateStatus = (id, status) => {
    setOrders((prev) => prev.map((o) => o.id === id ? {
      ...o,
      status
    } : o));
    toast.success("Order status updated (local preview).");
  };
  return /* @__PURE__ */ jsxs(PortalShell, { role: "admin", title: "Orders", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsx(Switch, { checked: accepting, onCheckedChange: (v) => {
          setAccepting(v);
          toast.message(v ? "New orders enabled" : "New orders paused");
        } }),
        /* @__PURE__ */ jsx("span", { className: "text-sm", children: accepting ? "Accepting new orders" : "Not accepting new orders" })
      ] }),
      /* @__PURE__ */ jsxs("select", { value: filter, onChange: (e) => setFilter(e.target.value), className: "rounded-xl border border-input bg-background px-4 py-2 text-sm", children: [
        /* @__PURE__ */ jsx("option", { value: "all", children: "All statuses" }),
        statusOptions.map((s) => /* @__PURE__ */ jsx("option", { value: s, children: s.replace(/_/g, " ") }, s))
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "space-y-4", children: filtered.map((o) => /* @__PURE__ */ jsx(OrderCard, { order: o, onStatusChange: updateStatus }, o.id)) })
  ] });
}
function OrderCard({
  order,
  onStatusChange
}) {
  return /* @__PURE__ */ jsxs("div", { className: "rounded-2xl ring-1 ring-hairline bg-card p-5", children: [
    /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap items-start justify-between gap-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("p", { className: "font-mono text-xs text-muted-foreground", children: order.orderNo }),
        /* @__PURE__ */ jsx("p", { className: "font-medium mt-1", children: order.customerName }),
        order.isNewCustomer && /* @__PURE__ */ jsx("span", { className: "inline-block mt-1 text-[10px] uppercase tracking-widest text-emerald-600 dark:text-emerald-400", children: "New customer" })
      ] }),
      /* @__PURE__ */ jsxs("p", { className: "font-display text-lg", children: [
        "$",
        order.total
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "mt-4 grid sm:grid-cols-2 gap-2 text-sm text-muted-foreground", children: [
      /* @__PURE__ */ jsx("p", { children: order.mealTitle }),
      /* @__PURE__ */ jsx("p", { children: order.serviceDate }),
      /* @__PURE__ */ jsx("p", { children: order.address }),
      /* @__PURE__ */ jsxs("p", { children: [
        order.payment.toUpperCase(),
        " · ",
        order.phone
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "mt-4 flex flex-wrap gap-2", children: statusOptions.map((s) => /* @__PURE__ */ jsx("button", { type: "button", onClick: () => onStatusChange(order.id, s), className: `px-3 py-1 rounded-full text-xs font-medium capitalize transition-colors ${order.status === s ? "bg-primary text-primary-foreground" : "ring-1 ring-hairline text-muted-foreground hover:text-foreground"}`, children: s.replace(/_/g, " ") }, s)) })
  ] });
}
export {
  AdminOrders as component
};
