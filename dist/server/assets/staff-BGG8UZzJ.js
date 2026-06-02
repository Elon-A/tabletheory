import { jsxs, jsx } from "react/jsx-runtime";
import { useState } from "react";
import { P as PortalShell } from "./portal-shell-BvT_-mX5.js";
import { b as mockStaff } from "./admin-data-VMVAsrzv.js";
import { toast } from "sonner";
import "@tanstack/react-router";
import "lucide-react";
import "./router-CCuGEN4w.js";
import "@tanstack/react-query";
import "./meals-CXwz3GYz.js";
import "clsx";
import "tailwind-merge";
function AdminStaff() {
  const [staff, setStaff] = useState(mockStaff);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const addStaff = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const member = {
      id: `s${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      role: "customer_care",
      active: true,
      lastActive: (/* @__PURE__ */ new Date()).toISOString()
    };
    setStaff((s) => [...s, member]);
    setName("");
    setEmail("");
    toast.success("Staff account created (local preview).");
  };
  return /* @__PURE__ */ jsxs(PortalShell, { role: "admin", title: "Staff accounts", children: [
    /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground mb-8", children: "Create customer-care logins for order follow-up and delivery tracking." }),
    /* @__PURE__ */ jsxs("form", { onSubmit: addStaff, className: "grid sm:grid-cols-3 gap-3 mb-10 p-5 rounded-2xl ring-1 ring-hairline bg-card", children: [
      /* @__PURE__ */ jsx("input", { value: name, onChange: (e) => setName(e.target.value), placeholder: "Full name", className: "rounded-xl border border-input bg-background px-4 py-2 text-sm" }),
      /* @__PURE__ */ jsx("input", { type: "email", value: email, onChange: (e) => setEmail(e.target.value), placeholder: "Email", className: "rounded-xl border border-input bg-background px-4 py-2 text-sm" }),
      /* @__PURE__ */ jsx("button", { type: "submit", className: "rounded-full bg-primary text-primary-foreground text-sm font-medium py-2", children: "Add staff member" })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "rounded-2xl ring-1 ring-hairline overflow-hidden", children: /* @__PURE__ */ jsxs("table", { className: "w-full text-sm", children: [
      /* @__PURE__ */ jsx("thead", { className: "bg-surface/80 text-left text-[10px] uppercase tracking-widest text-muted-foreground", children: /* @__PURE__ */ jsxs("tr", { children: [
        /* @__PURE__ */ jsx("th", { className: "px-4 py-3 font-medium", children: "Name" }),
        /* @__PURE__ */ jsx("th", { className: "px-4 py-3 font-medium", children: "Email" }),
        /* @__PURE__ */ jsx("th", { className: "px-4 py-3 font-medium", children: "Role" }),
        /* @__PURE__ */ jsx("th", { className: "px-4 py-3 font-medium", children: "Status" })
      ] }) }),
      /* @__PURE__ */ jsx("tbody", { children: staff.map((s) => /* @__PURE__ */ jsxs("tr", { className: "border-t border-hairline", children: [
        /* @__PURE__ */ jsx("td", { className: "px-4 py-4 font-medium", children: s.name }),
        /* @__PURE__ */ jsx("td", { className: "px-4 py-4 text-muted-foreground", children: s.email }),
        /* @__PURE__ */ jsx("td", { className: "px-4 py-4 capitalize", children: s.role.replace(/_/g, " ") }),
        /* @__PURE__ */ jsx("td", { className: "px-4 py-4", children: /* @__PURE__ */ jsx("span", { className: s.active ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground", children: s.active ? "Active" : "Inactive" }) })
      ] }, s.id)) })
    ] }) })
  ] });
}
export {
  AdminStaff as component
};
