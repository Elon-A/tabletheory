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
function AdminCustomers() {
  return /* @__PURE__ */ jsxs(PortalShell, { role: "admin", title: "Customers", children: [
    /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground mb-8", children: "Identify new vs repeat diners and review order history before MySQL sync." }),
    /* @__PURE__ */ jsx("div", { className: "rounded-2xl ring-1 ring-hairline overflow-hidden", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-sm", children: [
      /* @__PURE__ */ jsx("thead", { className: "bg-surface/80 text-left text-[10px] uppercase tracking-widest text-muted-foreground", children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "px-4 py-3 font-medium", children: "Customer" }),
        /* @__PURE__ */ jsx("th", { className: "px-4 py-3 font-medium hidden md:table-cell", children: "Phone" }),
        /* @__PURE__ */ jsx("th", { className: "px-4 py-3 font-medium", children: "Orders" }),
        /* @__PURE__ */ jsx("th", { className: "px-4 py-3 font-medium", children: "Spent" }),
        /* @__PURE__ */ jsx("th", { className: "px-4 py-3 font-medium", children: "Type" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { children: mockCustomers.map((c) => /* @__PURE__ */ jsxs("tr", { className: "border-t border-hairline hover:bg-surface/40", children: [
        /* @__PURE__ */ jsxs("td", { className: "px-4 py-4", children: [
          /* @__PURE__ */ jsx("p", { className: "font-medium", children: c.name }),
          c.email && /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground", children: c.email })
        ] }),
        /* @__PURE__ */ jsx("td", { className: "px-4 py-4 hidden md:table-cell text-muted-foreground", children: c.phone }),
        /* @__PURE__ */ jsx("td", { className: "px-4 py-4", children: c.ordersCount }),
        /* @__PURE__ */ jsxs("td", { className: "px-4 py-4", children: [
          "$",
          c.totalSpent
        ] }),
        /* @__PURE__ */ jsx("td", { className: "px-4 py-4", children: /* @__PURE__ */ jsx("span", { className: `text-[10px] uppercase tracking-widest ${c.isNew ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`, children: c.isNew ? "New" : "Returning" }) })
      ] }, c.id)) })
    ] }) })
  ] });
}
export {
  AdminCustomers as component
};
