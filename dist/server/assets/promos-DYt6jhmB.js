import { jsxs, jsx } from "react/jsx-runtime";
import { useState } from "react";
import { P as PortalShell } from "./portal-shell-BvT_-mX5.js";
import { c as mockPromos } from "./admin-data-VMVAsrzv.js";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import "@tanstack/react-router";
import "./router-CCuGEN4w.js";
import "@tanstack/react-query";
import "./meals-CXwz3GYz.js";
import "clsx";
import "tailwind-merge";
function AdminPromos() {
  const [promos, setPromos] = useState(mockPromos);
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState("10");
  const addPromo = (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    const entry = {
      id: `p${Date.now()}`,
      code: code.toUpperCase(),
      discountPercent: Number(percent),
      uses: 0,
      maxUses: 100,
      active: true,
      expiresAt: "2026-12-31"
    };
    setPromos((p) => [entry, ...p]);
    setCode("");
    toast.success("Promo created (local preview).");
  };
  const toggle = (id) => {
    setPromos((p) => p.map((x) => x.id === id ? {
      ...x,
      active: !x.active
    } : x));
  };
  return /* @__PURE__ */ jsxs(PortalShell, { role: "admin", title: "Promotions", children: [
    /* @__PURE__ */ jsxs("form", { onSubmit: addPromo, className: "flex flex-wrap gap-3 mb-10 p-5 rounded-2xl ring-1 ring-hairline bg-card", children: [
      /* @__PURE__ */ jsx("input", { value: code, onChange: (e) => setCode(e.target.value), placeholder: "CODE", className: "rounded-xl border border-input bg-background px-4 py-2 text-sm uppercase flex-1 min-w-[120px]" }),
      /* @__PURE__ */ jsx("input", { type: "number", value: percent, onChange: (e) => setPercent(e.target.value), className: "rounded-xl border border-input bg-background px-4 py-2 text-sm w-24", min: 1, max: 100 }),
      /* @__PURE__ */ jsx("span", { className: "self-center text-sm text-muted-foreground", children: "% off" }),
      /* @__PURE__ */ jsxs("button", { type: "submit", className: "inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium", children: [
        /* @__PURE__ */ jsx(Plus, { className: "size-4" }),
        "Add code"
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "grid sm:grid-cols-2 gap-4", children: promos.map((p) => /* @__PURE__ */ jsxs("div", { className: "rounded-2xl ring-1 ring-hairline p-5 flex justify-between items-start", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("p", { className: "font-mono font-medium text-lg", children: p.code }),
        /* @__PURE__ */ jsxs("p", { className: "text-sm text-muted-foreground mt-1", children: [
          p.discountPercent,
          "% off"
        ] }),
        /* @__PURE__ */ jsxs("p", { className: "text-xs text-muted-foreground mt-2", children: [
          p.uses,
          "/",
          p.maxUses,
          " uses · expires ",
          p.expiresAt
        ] })
      ] }),
      /* @__PURE__ */ jsx("button", { type: "button", onClick: () => toggle(p.id), className: `text-xs font-medium uppercase tracking-widest px-3 py-1 rounded-full ring-1 ${p.active ? "ring-emerald-500/40 text-emerald-700 dark:text-emerald-400" : "ring-hairline text-muted-foreground"}`, children: p.active ? "Active" : "Paused" })
    ] }, p.id)) })
  ] });
}
export {
  AdminPromos as component
};
