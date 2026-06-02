import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  DEMO_ACCOUNTS,
  getPortalRole,
  setPortalRole,
  verifyPortalLogin,
  type PortalRole,
} from "@/lib/portal-auth";
import { Shield, Headphones } from "lucide-react";

export const Route = createFileRoute("/portal")({
  head: () => ({
    meta: [{ title: "Team Portal — Table Theory" }],
  }),
  component: PortalLogin,
});

function PortalLogin() {
  const navigate = useNavigate();
  const existing = typeof window !== "undefined" ? getPortalRole() : null;
  const [role, setRole] = useState<PortalRole>(existing ?? "admin");
  const [email, setEmail] = useState(DEMO_ACCOUNTS.admin.email);
  const [password, setPassword] = useState("");

  const switchRole = (r: PortalRole) => {
    setRole(r);
    setEmail(DEMO_ACCOUNTS[r].email);
    setPassword("");
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyPortalLogin(role, email, password)) {
      toast.error("Invalid email or password.");
      return;
    }
    setPortalRole(role);
    toast.success(`Signed in as ${role}.`);
    navigate({ to: role === "admin" ? "/admin" : "/staff" });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-6 py-5 border-b border-hairline">
        <Link to="/" className="font-display font-semibold tracking-tight text-lg">
          Table Theory
        </Link>
      </header>

      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Team portal
          </p>
          <h1 className="font-display text-3xl font-medium tracking-tight">Sign in</h1>
          <p className="text-sm text-muted-foreground mt-2 mb-8">
            Admin and staff interfaces use demo credentials until MySQL is connected.
          </p>

          <div className="grid grid-cols-2 gap-2 mb-8">
            <button
              type="button"
              onClick={() => switchRole("admin")}
              className={`rounded-xl p-4 text-left ring-1 transition-all ${
                role === "admin"
                  ? "ring-foreground bg-surface"
                  : "ring-hairline hover:ring-foreground/20"
              }`}
            >
              <Shield className="size-5 mb-2" />
              <span className="text-sm font-medium block">Admin</span>
              <span className="text-xs text-muted-foreground">Full kitchen control</span>
            </button>
            <button
              type="button"
              onClick={() => switchRole("staff")}
              className={`rounded-xl p-4 text-left ring-1 transition-all ${
                role === "staff"
                  ? "ring-foreground bg-surface"
                  : "ring-hairline hover:ring-foreground/20"
              }`}
            >
              <Headphones className="size-5 mb-2" />
              <span className="text-sm font-medium block">Staff</span>
              <span className="text-xs text-muted-foreground">Orders & follow-up</span>
            </button>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                autoComplete="username"
              />
            </div>
            <div>
              <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={role === "admin" ? "admin123" : "staff123"}
                className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                autoComplete="current-password"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Demo: <span className="font-mono">{DEMO_ACCOUNTS[role].email}</span> /{" "}
              <span className="font-mono">{DEMO_ACCOUNTS[role].password}</span>
            </p>
            <button
              type="submit"
              className="w-full py-3.5 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Sign in as {role}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
