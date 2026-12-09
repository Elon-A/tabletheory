import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { confirmCustomerPasswordReset } from "@/lib/api/backend.functions";
import { BrandLockup } from "@/components/table-theory/brand-lockup";
import { Toaster } from "@/components/ui/sonner";

export const Route = createFileRoute("/account_/reset-password")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === "string" ? search.token : "",
  }),
  head: () => ({
    meta: [
      { title: "Reset password — Table Theory" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ResetCustomerPassword,
});

function ResetCustomerPassword() {
  const { token } = Route.useSearch();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const tokenOk = useMemo(() => token.trim().length >= 32, [token]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await confirmCustomerPasswordReset({
        data: { token: token.trim(), newPassword: password },
      });
      toast.success("Password updated. Sign in with your new password.");
      navigate({ to: "/account" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not reset password.");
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
      <div className="flex-1 flex items-start justify-center px-6 py-14">
        <div className="w-full max-w-md">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-3">
            Account
          </p>
          <h1 className="font-display text-3xl font-medium tracking-tight">Choose a new password</h1>
          <p className="text-sm text-muted-foreground mt-2 mb-8">
            Use at least 8 characters. This link works once and expires in an hour.
          </p>

          {!tokenOk ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                This reset link is missing or invalid.
              </div>
              <Link
                to="/account/forgot-password"
                className="inline-flex text-sm font-medium hover:underline"
              >
                Request a new link
              </Link>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  New password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Confirm password
                </label>
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  minLength={8}
                  className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                  autoComplete="new-password"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 disabled:opacity-60"
              >
                {busy ? "Saving…" : "Update password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
