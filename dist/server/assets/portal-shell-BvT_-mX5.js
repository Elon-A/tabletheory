import { jsxs, jsx } from "react/jsx-runtime";
import { useRouterState, Link } from "@tanstack/react-router";
import { LogOut, LayoutDashboard, Salad, Package, Users, BarChart3, Percent, MessageSquare, UserCog } from "lucide-react";
import { c as clearPortalRole } from "./router-CCuGEN4w.js";
import { c as cn } from "./meals-CXwz3GYz.js";
const adminNav = [
  { to: "/admin", label: "Dashboard", icon: /* @__PURE__ */ jsx(LayoutDashboard, { className: "size-4" }) },
  { to: "/admin/meals", label: "Daily meals", icon: /* @__PURE__ */ jsx(Salad, { className: "size-4" }) },
  { to: "/admin/orders", label: "Orders", icon: /* @__PURE__ */ jsx(Package, { className: "size-4" }) },
  { to: "/admin/customers", label: "Customers", icon: /* @__PURE__ */ jsx(Users, { className: "size-4" }) },
  { to: "/admin/analytics", label: "Analytics", icon: /* @__PURE__ */ jsx(BarChart3, { className: "size-4" }) },
  { to: "/admin/promos", label: "Promotions", icon: /* @__PURE__ */ jsx(Percent, { className: "size-4" }) },
  { to: "/admin/feedback", label: "Feedback", icon: /* @__PURE__ */ jsx(MessageSquare, { className: "size-4" }) },
  { to: "/admin/staff", label: "Staff", icon: /* @__PURE__ */ jsx(UserCog, { className: "size-4" }) }
];
const staffNav = [
  { to: "/staff", label: "Orders", icon: /* @__PURE__ */ jsx(Package, { className: "size-4" }) },
  { to: "/staff/customers", label: "Customers", icon: /* @__PURE__ */ jsx(Users, { className: "size-4" }) }
];
function PortalShell({
  role,
  title,
  children
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const nav = role === "admin" ? adminNav : staffNav;
  const home = role === "admin" ? "/admin" : "/staff";
  const logout = () => {
    clearPortalRole();
    window.location.href = "/portal";
  };
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen bg-background text-foreground flex", children: [
    /* @__PURE__ */ jsxs("aside", { className: "hidden md:flex w-56 shrink-0 flex-col border-r border-hairline bg-surface/50", children: [
      /* @__PURE__ */ jsxs("div", { className: "p-6 border-b border-hairline", children: [
        /* @__PURE__ */ jsx(Link, { to: "/", className: "font-display font-semibold tracking-tight text-lg block", children: "Table Theory" }),
        /* @__PURE__ */ jsxs("p", { className: "text-[10px] uppercase tracking-widest text-muted-foreground mt-1", children: [
          role === "admin" ? "Admin" : "Staff",
          " portal"
        ] })
      ] }),
      /* @__PURE__ */ jsx("nav", { className: "flex-1 p-3 space-y-0.5", children: nav.map((item) => {
        const active = item.to === home ? pathname === item.to || pathname === `${item.to}/` : pathname.startsWith(item.to);
        return /* @__PURE__ */ jsxs(
          Link,
          {
            to: item.to,
            className: cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-accent"
            ),
            children: [
              item.icon,
              item.label
            ]
          },
          item.to
        );
      }) }),
      /* @__PURE__ */ jsx("div", { className: "p-3 border-t border-hairline", children: /* @__PURE__ */ jsxs(
        "button",
        {
          type: "button",
          onClick: logout,
          className: "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors",
          children: [
            /* @__PURE__ */ jsx(LogOut, { className: "size-4" }),
            "Sign out"
          ]
        }
      ) })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex-1 flex flex-col min-w-0", children: [
      /* @__PURE__ */ jsxs("header", { className: "sticky top-0 z-30 border-b border-hairline bg-background/90 backdrop-blur-md px-4 py-4 md:px-8 flex items-center justify-between gap-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("h1", { className: "font-display text-xl font-medium tracking-tight", children: title }),
          /* @__PURE__ */ jsxs("p", { className: "text-xs text-muted-foreground mt-0.5 md:hidden capitalize", children: [
            role,
            " portal"
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsx(
            Link,
            {
              to: "/",
              className: "text-xs font-medium text-muted-foreground hover:text-foreground hidden sm:inline",
              children: "View site"
            }
          ),
          /* @__PURE__ */ jsx(
            "button",
            {
              type: "button",
              onClick: logout,
              className: "md:hidden text-xs font-medium px-3 py-1.5 rounded-full ring-1 ring-hairline",
              children: "Sign out"
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "md:hidden border-b border-hairline overflow-x-auto no-scrollbar", children: /* @__PURE__ */ jsx("div", { className: "flex gap-1 p-2 min-w-max", children: nav.map((item) => {
        const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
        return /* @__PURE__ */ jsx(
          Link,
          {
            to: item.to,
            className: cn(
              "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap",
              active ? "bg-primary text-primary-foreground" : "text-muted-foreground"
            ),
            children: item.label
          },
          item.to
        );
      }) }) }),
      /* @__PURE__ */ jsx("main", { className: "flex-1 p-4 md:p-8", children })
    ] })
  ] });
}
function StatCard({
  label,
  value,
  hint
}) {
  return /* @__PURE__ */ jsxs("div", { className: "rounded-2xl bg-card ring-1 ring-hairline p-5", children: [
    /* @__PURE__ */ jsx("p", { className: "text-[10px] font-medium uppercase tracking-widest text-muted-foreground", children: label }),
    /* @__PURE__ */ jsx("p", { className: "font-display text-2xl font-medium mt-2 tracking-tight", children: value }),
    hint && /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground mt-1", children: hint })
  ] });
}
export {
  PortalShell as P,
  StatCard as S
};
