import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { getCurrentUser, loginStaff } from "@/lib/api/backend.functions";
import { BrandLockup } from "@/components/table-theory/brand-lockup";
import { Toaster } from "@/components/ui/sonner";

export const Route = createFileRoute("/portal")({
  head: () => ({
    meta: [
      { title: "Team Portal — Table Theory" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  beforeLoad: async () => {
    const user = await getCurrentUser();
    if (user?.portalRole === "admin") {
      throw redirect({ to: "/admin" });
    }
    if (user?.portalRole === "rider") {
      throw redirect({ to: "/rider" });
    }
    if (user) {
      throw redirect({ to: "/staff" });
    }
  },
  component: PortalLogin,
});

function PortalLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const user = await loginStaff({ data: { email, password } });
      toast.success(`Welcome, ${user.name}.`);
      const dest =
        user.portalRole === "admin"
          ? "/admin"
          : user.portalRole === "rider"
            ? "/rider"
            : "/staff";
      navigate({ to: dest });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Sign-in failed.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Toaster />
      <header className="px-6 py-5 border-b border-hairline">
        <BrandLockup />
      </header>

      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Team portal
          </p>
          <h1 className="font-display text-3xl font-medium tracking-tight">Sign in</h1>
          <p className="text-sm text-muted-foreground mt-2 mb-8">
            Use your work email. You&apos;ll be taken to the right desk for your role.
          </p>

          <form onSubmit={onSubmit} className="space-y-4" autoComplete="on">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                {error}
              </div>
            )}
            <div>
              <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                autoComplete="username"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                autoComplete="current-password"
                required
              />
              <div className="mt-2 flex justify-end">
                <Link
                  to="/portal/forgot-password"
                  className="text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  Forgot password?
                </Link>
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground transition-colors">
              Back to storefront
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
