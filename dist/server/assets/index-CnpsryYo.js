import { jsxs, jsx } from "react/jsx-runtime";
import { useState } from "react";
import { P as PortalShell } from "./portal-shell-BvT_-mX5.js";
import { m as mockOrders } from "./admin-data-VMVAsrzv.js";
import { toast } from "sonner";
import { Phone } from "lucide-react";
import "@tanstack/react-router";
import "./router-CCuGEN4w.js";
import "@tanstack/react-query";
import "./meals-CXwz3GYz.js";
import "clsx";
import "tailwind-merge";
const staffStatuses = ["pending", "confirmed", "out_for_delivery", "delivered"];
function StaffOrders() {
  const [orders, setOrders] = useState(mockOrders);
  const updateStatus = (id, status) => {
    setOrders((prev) => prev.map((o) => o.id === id ? {
      ...o,
      status
    } : o));
    toast.success("Status updated.");
  };
  const pending = orders.filter((o) => o.status === "pending");
  return /* @__PURE__ */ jsxs(PortalShell, { role: "staff", title: "Order desk", children: [
    /* @__PURE__ */ jsxs("p", { className: "text-sm text-muted-foreground mb-6", children: [
      pending.length,
      " order",
      pending.length !== 1 ? "s" : "",
      " need attention. Confirm, track, and update delivery status."
    ] }),
    /* @__PURE__ */ jsx("div", { className: "space-y-4", children: orders.map((o) => /* @__PURE__ */ jsxs("div", { className: "rounded-2xl ring-1 ring-hairline bg-card p-5", children: [
      /* @__PURE__ */ jsxs("div", { className: "flex flex-wrap justify-between gap-2", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("p", { className: "font-mono text-xs text-muted-foreground", children: o.orderNo }),
          /* @__PURE__ */ jsx("p", { className: "font-medium mt-1", children: o.customerName }),
          /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground mt-1", children: o.serviceDate })
        ] }),
        /* @__PURE__ */ jsx("span", { className: "text-xs uppercase tracking-widest capitalize text-muted-foreground self-start", children: o.status.replace(/_/g, " ") })
      ] }),
      /* @__PURE__ */ jsx("p", { className: "text-sm mt-3 line-clamp-2", children: o.mealTitle }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground mt-1", children: o.address }),
      /* @__PURE__ */ jsxs("a", { href: `tel:${o.phone.replace(/\s/g, "")}`, className: "inline-flex items-center gap-2 mt-3 text-sm font-medium hover:underline", children: [
        /* @__PURE__ */ jsx(Phone, { className: "size-4" }),
        o.phone
      ] }),
      /* @__PURE__ */ jsx("div", { className: "mt-4 flex flex-wrap gap-2", children: staffStatuses.map((s) => /* @__PURE__ */ jsx("button", { type: "button", onClick: () => updateStatus(o.id, s), className: `px-3 py-1 rounded-full text-xs font-medium capitalize ${o.status === s ? "bg-primary text-primary-foreground" : "ring-1 ring-hairline text-muted-foreground"}`, children: s.replace(/_/g, " ") }, s)) })
    ] }, o.id)) })
  ] });
}
export {
  StaffOrders as component
};
