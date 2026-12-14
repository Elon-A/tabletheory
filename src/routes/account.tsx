import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  changeCustomerAccountPassword,
  fetchLocations,
  fetchSettings,
  getCurrentCustomer,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
  saveCustomerAccount,
} from "@/lib/api/backend.functions";
import type { DeliveryLocationRecord } from "@/lib/types";
import { BrandLockup } from "@/components/table-theory/brand-lockup";
import { ThemeToggle } from "@/components/table-theory/theme-toggle";
import { GoogleSignInButton, SocialSignInButton } from "@/components/table-theory/google-sign-in-button";
import { Toaster } from "@/components/ui/sonner";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-foreground/20";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Your Account | Table Theory" },
      {
        name: "description",
        content: "Sign in or create your Table Theory account to manage orders and delivery details.",
      },
    ],
  }),
  component: AccountPage,
});

type AuthTab = "login" | "register";

function AccountPage() {
  const [loading, setLoading] = useState(true);
  const [customer, setCustomer] = useState<Awaited<ReturnType<typeof getCurrentCustomer>>>(null);
  const [tab, setTab] = useState<AuthTab>("login");
  const [locations, setLocations] = useState<DeliveryLocationRecord[]>([]);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [facebookEnabled, setFacebookEnabled] = useState(false);
  const [instagramEnabled, setInstagramEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [claimOrderNo, setClaimOrderNo] = useState("");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [locationId, setLocationId] = useState<number | "">("");
  const [addressDetail, setAddressDetail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const [profile, locs, settings] = await Promise.all([
        getCurrentCustomer(),
        fetchLocations({ data: { activeOnly: true } }),
        fetchSettings(),
      ]);
      setCustomer(profile);
      setLocations(locs);
      setGoogleEnabled(Boolean(settings.googleAuthReady));
      setFacebookEnabled(Boolean(settings.facebookAuthReady));
      setInstagramEnabled(Boolean(settings.instagramAuthReady));
      if (profile) {
        setName(profile.name);
        setPhone(profile.phone ?? "");
        setEmail(profile.email ?? "");
        setLocationId(profile.preferredLocationId ?? "");
        setAddressDetail(profile.addressDetail ?? "");
      }
    } catch {
      setCustomer(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get("oauthError");
    if (!oauthError) return;
    const msg =
      oauthError === "access_denied"
        ? "Google sign-in was cancelled."
        : oauthError === "missing_code"
          ? "Google sign-in did not complete."
          : oauthError;
    toast.error(msg);
    window.history.replaceState({}, "", "/account");
  }, []);

  const onLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const profile = await loginCustomer({ data: { identifier, password } });
      setCustomer(profile);
      setName(profile.name);
      setPhone(profile.phone ?? "");
      setEmail(profile.email ?? "");
      setLocationId(profile.preferredLocationId ?? "");
      setAddressDetail(profile.addressDetail ?? "");
      setPassword("");
      toast.success(`Welcome back, ${profile.name}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  const onRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const profile = await registerCustomer({
        data: {
          name: regName,
          phone: regPhone,
          email: regEmail || undefined,
          password: regPassword,
          claimOrderNo: claimOrderNo.trim() || undefined,
        },
      });
      setRegPassword("");
      const first = profile.name.trim().split(/\s+/)[0] || "";
      const qs = new URLSearchParams({ welcome: "1" });
      if (first) qs.set("hello", first);
      window.location.assign(`/?${qs.toString()}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create account.");
      setBusy(false);
    }
  };

  const onSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const profile = await saveCustomerAccount({
        data: {
          name,
          phone,
          email: email || undefined,
          preferredLocationId: locationId === "" ? null : locationId,
          addressDetail: addressDetail || undefined,
        },
      });
      setCustomer(profile);
      toast.success("Profile saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setBusy(false);
    }
  };

  const onChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await changeCustomerAccountPassword({
        data: { currentPassword, newPassword },
      });
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setBusy(false);
    }
  };

  const onLogout = async () => {
    setBusy(true);
    try {
      await logoutCustomer();
      setCustomer(null);
      setPassword("");
      toast.success("Signed out.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not sign out.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-6 py-5 border-b border-hairline flex items-center justify-between">
        <BrandLockup />
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            to="/"
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Back to menu
          </Link>
        </div>
      </header>

      <div className="flex-1 flex items-start justify-center px-6 py-14">
        <div className="w-full max-w-md">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : customer ? (
            <div className="space-y-10">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-3">
                  Your account
                </p>
                <h1 className="font-display text-3xl font-medium tracking-tight">
                  {customer.name}
                </h1>
                {customer.orderCount > 0 && (
                  <div className="mt-4 inline-flex items-center gap-2 rounded-full ring-1 ring-hairline bg-surface px-3.5 py-1.5 text-xs font-medium">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    {customer.orderCount === 1
                      ? "You've ordered once. Welcome back"
                      : `You've ordered ${customer.orderCount} times`}
                  </div>
                )}
                <p className="text-sm text-muted-foreground mt-2">
                  Saved details fill in automatically when you reserve a plate.
                  {[
                    customer.googleLinked ? "Google" : null,
                    customer.facebookLinked ? "Facebook" : null,
                    customer.instagramLinked ? "Instagram" : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")
                    ? ` Linked: ${[
                        customer.googleLinked ? "Google" : null,
                        customer.facebookLinked ? "Facebook" : null,
                        customer.instagramLinked ? "Instagram" : null,
                      ]
                        .filter(Boolean)
                        .join(", ")}.`
                    : ""}
                </p>
                <Link
                  to="/account/orders"
                  className="inline-block mt-3 text-sm font-medium underline underline-offset-4"
                >
                  View orders & live tracking
                </Link>
                <Link
                  to="/account/plans"
                  className="inline-block mt-3 ml-4 text-sm font-medium underline underline-offset-4"
                >
                  Weekly meal plan
                </Link>
              </div>

              <form onSubmit={onSaveProfile} className="space-y-4">
                <Field label="Name">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className={inputClass}
                  />
                </Field>
                <Field label="Phone">
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    inputMode="tel"
                    className={inputClass}
                  />
                </Field>
                <Field label="Email">
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    type="email"
                    className={inputClass}
                  />
                </Field>
                <Field label="Default delivery area">
                  <select
                    value={locationId === "" ? "" : String(locationId)}
                    onChange={(e) =>
                      setLocationId(e.target.value ? Number(e.target.value) : "")
                    }
                    className={inputClass}
                  >
                    <option value="">Select area…</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Default address details">
                  <input
                    value={addressDetail}
                    onChange={(e) => setAddressDetail(e.target.value)}
                    placeholder="Plot, landmark, building…"
                    maxLength={200}
                    className={inputClass}
                  />
                </Field>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3.5 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 disabled:opacity-60"
                >
                  {busy ? "Saving…" : "Save details"}
                </button>
              </form>

              <form onSubmit={onChangePassword} className="space-y-4 pt-2 border-t border-hairline">
                <p className="text-sm font-medium pt-6">
                  {customer.hasPassword ? "Change password" : "Set a password"}
                </p>
                {!customer.hasPassword && (
                  <p className="text-xs text-muted-foreground">
                    Optional. Lets you also sign in with phone/email if you prefer not to use Google
                    every time.
                  </p>
                )}
                {customer.hasPassword && (
                  <Field label="Current password">
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      className={inputClass}
                      autoComplete="current-password"
                    />
                  </Field>
                )}
                <Field label={customer.hasPassword ? "New password" : "Password"}>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={6}
                    className={inputClass}
                    autoComplete="new-password"
                  />
                </Field>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 rounded-full ring-1 ring-hairline text-sm font-medium hover:ring-foreground/30 disabled:opacity-60"
                >
                  {customer.hasPassword ? "Update password" : "Set password"}
                </button>
              </form>

              <button
                type="button"
                onClick={() => void onLogout()}
                disabled={busy}
                className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-3">
                Customer account
              </p>
              <h1 className="font-display text-3xl font-medium tracking-tight">
                {tab === "login" ? "Sign in" : "Create account"}
              </h1>
              <p className="text-sm text-muted-foreground mt-2 mb-8">
                Save your phone, email, and delivery details so checkout is faster next time.
              </p>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-surface ring-1 ring-hairline mb-8">
                <button
                  type="button"
                  onClick={() => setTab("login")}
                  className={`rounded-lg py-2.5 text-sm font-medium transition-colors ${
                    tab === "login" ? "bg-background shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => setTab("register")}
                  className={`rounded-lg py-2.5 text-sm font-medium transition-colors ${
                    tab === "register" ? "bg-background shadow-sm" : "text-muted-foreground"
                  }`}
                >
                  Register
                </button>
              </div>

              {(googleEnabled || facebookEnabled || instagramEnabled) && (
                <div className="mb-6 space-y-3">
                  {googleEnabled && <GoogleSignInButton returnTo="/account" />}
                  {facebookEnabled && (
                    <SocialSignInButton provider="facebook" returnTo="/account" />
                  )}
                  {instagramEnabled && (
                    <SocialSignInButton provider="instagram" returnTo="/account" />
                  )}
                  <div className="flex items-center gap-3 text-[11px] uppercase tracking-widest text-muted-foreground">
                    <span className="flex-1 h-px bg-hairline" />
                    or
                    <span className="flex-1 h-px bg-hairline" />
                  </div>
                </div>
              )}

              {tab === "login" ? (
                <form onSubmit={onLogin} className="space-y-4">
                  <Field label="Phone or email">
                    <input
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                      className={inputClass}
                      autoComplete="username"
                    />
                  </Field>
                  <Field label="Password">
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className={inputClass}
                      autoComplete="current-password"
                    />
                  </Field>
                  <div className="flex justify-end -mt-1">
                    <Link
                      to="/account/forgot-password"
                      className="text-xs font-medium text-muted-foreground hover:text-foreground"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-3.5 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 disabled:opacity-60"
                  >
                    {busy ? "Signing in…" : "Sign in"}
                  </button>
                </form>
              ) : (
                <form onSubmit={onRegister} className="space-y-4">
                  <Field label="Name">
                    <input
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      required
                      className={inputClass}
                      autoComplete="name"
                    />
                  </Field>
                  <Field label="Phone">
                    <input
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      required
                      inputMode="tel"
                      className={inputClass}
                      autoComplete="tel"
                    />
                  </Field>
                  <Field label="Email (optional)">
                    <input
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      type="email"
                      className={inputClass}
                      autoComplete="email"
                    />
                  </Field>
                  <Field label="Password (min 8 characters)">
                    <input
                      type="password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      required
                      minLength={8}
                      className={inputClass}
                      autoComplete="new-password"
                    />
                  </Field>
                  <Field label="Claim order # (only if this phone already ordered as guest)">
                    <input
                      value={claimOrderNo}
                      onChange={(e) => setClaimOrderNo(e.target.value)}
                      placeholder="e.g. TT-…"
                      className={inputClass}
                      autoComplete="off"
                    />
                  </Field>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-3.5 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 disabled:opacity-60"
                  >
                    {busy ? "Creating…" : "Create account"}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>

      <Toaster position="top-center" />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}
