import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { getCurrentUser, loginStaff } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/portal")({
  head: () => ({
    meta: [{ title: "Team Portal — Table Theory" }],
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

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      toast.error(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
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
            Use your work email. You&apos;ll be taken to the right desk for your role.
          </p>

          <form onSubmit={onSubmit} className="space-y-4" autoComplete="on">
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
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                autoComplete="current-password"
                required
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
