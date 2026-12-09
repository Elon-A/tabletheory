import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { requestCustomerPasswordReset } from "@/lib/api/backend.functions";
import { BrandLockup } from "@/components/table-theory/brand-lockup";
import { Toaster } from "@/components/ui/sonner";

export const Route = createFileRoute("/account_/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot password — Table Theory" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ForgotCustomerPassword,
});

function ForgotCustomerPassword() {
  const [identifier, setIdentifier] = useState("");
  const [busy, setBusy] = useState(false);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setDoneMessage(null);
    const viaWhatsApp = !identifier.includes("@");
    try {
      const res = await requestCustomerPasswordReset({ data: { identifier } });
      setDoneMessage(res.message);
      toast.success(viaWhatsApp ? "Check WhatsApp." : "Check your email.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send reset link.");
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
          <h1 className="font-display text-3xl font-medium tracking-tight">Forgot password</h1>
          <p className="text-sm text-muted-foreground mt-2 mb-8">
            Enter the <strong className="font-medium text-foreground">email</strong> or{" "}
            <strong className="font-medium text-foreground">phone</strong> on your account. We’ll
            send a reset link by email or WhatsApp.
          </p>

          {doneMessage ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-hairline bg-surface px-4 py-3 text-sm text-foreground/90">
                {doneMessage}
              </div>
              <Link
                to="/account"
                className="inline-flex text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                Back to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Email or phone
                </label>
                <input
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
                  autoComplete="username"
                  placeholder="you@email.com or +256…"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-3.5 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 disabled:opacity-60"
              >
                {busy ? "Sending…" : "Send reset link"}
              </button>
              <p className="text-center text-xs text-muted-foreground">
                <Link to="/account" className="hover:text-foreground">
                  Back to sign in
                </Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
