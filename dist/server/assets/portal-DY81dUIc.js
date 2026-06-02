import { jsxs, jsx } from "react/jsx-runtime";
import { useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { g as getPortalRole, D as DEMO_ACCOUNTS, v as verifyPortalLogin, s as setPortalRole } from "./router-CCuGEN4w.js";
import { Shield, Headphones } from "lucide-react";
import "@tanstack/react-query";
function PortalLogin() {
  const navigate = useNavigate();
  const existing = typeof window !== "undefined" ? getPortalRole() : null;
  const [role, setRole] = useState(existing ?? "admin");
  const [email, setEmail] = useState(DEMO_ACCOUNTS.admin.email);
  const [password, setPassword] = useState("");
  const switchRole = (r) => {
    setRole(r);
    setEmail(DEMO_ACCOUNTS[r].email);
    setPassword("");
  };
  const onSubmit = (e) => {
    e.preventDefault();
    if (!verifyPortalLogin(role, email, password)) {
      toast.error("Invalid email or password.");
      return;
    }
    setPortalRole(role);
    toast.success(`Signed in as ${role}.`);
    navigate({
      to: role === "admin" ? "/admin" : "/staff"
    });
  };
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen bg-background flex flex-col", children: [
    /* @__PURE__ */ jsx("header", { className: "px-6 py-5 border-b border-hairline", children: /* @__PURE__ */ jsx(Link, { to: "/", className: "font-display font-semibold tracking-tight text-lg", children: "Table Theory" }) }),
    /* @__PURE__ */ jsx("div", { className: "flex-1 flex items-center justify-center px-6 py-16", children: /* @__PURE__ */ jsxs("div", { className: "w-full max-w-md", children: [
      /* @__PURE__ */ jsx("p", { className: "text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-3", children: "Team portal" }),
      /* @__PURE__ */ jsx("h1", { className: "font-display text-3xl font-medium tracking-tight", children: "Sign in" }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground mt-2 mb-8", children: "Admin and staff interfaces use demo credentials until MySQL is connected." }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-2 mb-8", children: [
        /* @__PURE__ */ jsxs("button", { type: "button", onClick: () => switchRole("admin"), className: `rounded-xl p-4 text-left ring-1 transition-all ${role === "admin" ? "ring-foreground bg-surface" : "ring-hairline hover:ring-foreground/20"}`, children: [
          /* @__PURE__ */ jsx(Shield, { className: "size-5 mb-2" }),
          /* @__PURE__ */ jsx("span", { className: "text-sm font-medium block", children: "Admin" }),
          /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground", children: "Full kitchen control" })
        ] }),
        /* @__PURE__ */ jsxs("button", { type: "button", onClick: () => switchRole("staff"), className: `rounded-xl p-4 text-left ring-1 transition-all ${role === "staff" ? "ring-foreground bg-surface" : "ring-hairline hover:ring-foreground/20"}`, children: [
          /* @__PURE__ */ jsx(Headphones, { className: "size-5 mb-2" }),
          /* @__PURE__ */ jsx("span", { className: "text-sm font-medium block", children: "Staff" }),
          /* @__PURE__ */ jsx("span", { className: "text-xs text-muted-foreground", children: "Orders & follow-up" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("form", { onSubmit, className: "space-y-4", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "text-xs font-medium uppercase tracking-widest text-muted-foreground", children: "Email" }),
          /* @__PURE__ */ jsx("input", { type: "email", value: email, onChange: (e) => setEmail(e.target.value), className: "mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm", autoComplete: "username" })
        ] }),
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx("label", { className: "text-xs font-medium uppercase tracking-widest text-muted-foreground", children: "Password" }),
          /* @__PURE__ */ jsx("input", { type: "password", value: password, onChange: (e) => setPassword(e.target.value), placeholder: role === "admin" ? "admin123" : "staff123", className: "mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm", autoComplete: "current-password" })
        ] }),
        /* @__PURE__ */ jsxs("p", { className: "text-xs text-muted-foreground", children: [
          "Demo: ",
          /* @__PURE__ */ jsx("span", { className: "font-mono", children: DEMO_ACCOUNTS[role].email }),
          " /",
          " ",
          /* @__PURE__ */ jsx("span", { className: "font-mono", children: DEMO_ACCOUNTS[role].password })
        ] }),
        /* @__PURE__ */ jsxs("button", { type: "submit", className: "w-full py-3.5 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity", children: [
          "Sign in as ",
          role
        ] })
      ] })
    ] }) })
  ] });
}
export {
  PortalLogin as component
};
