import { jsxs, jsx } from "react/jsx-runtime";
import { P as PortalShell } from "./portal-shell-BvT_-mX5.js";
import { a as mockCustomers } from "./admin-data-VMVAsrzv.js";
import "@tanstack/react-router";
import "lucide-react";
import "./router-CCuGEN4w.js";
import "@tanstack/react-query";
import "react";
import "./meals-CXwz3GYz.js";
import "clsx";
import "tailwind-merge";
function StaffCustomers() {
  return /* @__PURE__ */ jsxs(PortalShell, { role: "staff", title: "Customers", children: [
    /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground mb-8", children: "Quick view for follow-up — full profiles live in admin." }),
    /* @__PURE__ */ jsx("ul", { className: "space-y-3", children: mockCustomers.map((c) => /* @__PURE__ */ jsxs("li", { className: "rounded-2xl ring-1 ring-hairline p-4 flex justify-between items-center", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("p", { className: "font-medium", children: c.name }),
        /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground", children: c.phone })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "text-right text-sm", children: [
        /* @__PURE__ */ jsxs("p", { children: [
          c.ordersCount,
          " orders"
        ] }),
        /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: c.isNew ? "New" : "Returning" })
      ] })
    ] }, c.id)) })
  ] });
}
export {
  StaffCustomers as component
};
