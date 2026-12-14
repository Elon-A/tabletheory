import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import {
  fetchAdminSettings,
  fetchNotifications,
  saveSettings,
  testNotification,
  uploadFavicon,
} from "@/lib/api/backend.functions";
import type { AppSettings, NotificationRecord } from "@/lib/types";
import { toast } from "sonner";
import {
  Bell,
  CheckCircle2,
  CircleAlert,
  CreditCard,
  KeyRound,
  Store,
  Copy,
  Upload,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { commonTimezones, formatNowInTimezone } from "@/lib/datetime";
import { BODY_FONTS, DISPLAY_FONTS, googleFontsStylesheetUrl } from "@/lib/fonts";
import { ImageCropDialog } from "@/components/admin/image-crop-dialog";

export const Route = createFileRoute("/admin/settings")({
  component: AdminSettings,
});

const adminRoute = getRouteApi("/admin");
const NOTIF_PAGE_SIZE = 6;

const labelClass =
  "block text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground";
const inputClass =
  "mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-foreground/20";

type TabId = "store" | "payments" | "signin" | "alerts";

function AdminSettings() {
  const { user } = adminRoute.useRouteContext();
  const isAdmin = Boolean(user.permissions?.isAdmin || user.role === "admin");
  const [form, setForm] = useState<
    | (AppSettings & {
        whatsappApiTokenConfigured?: boolean;
        senderApiTokenConfigured?: boolean;
        telegramBotTokenConfigured?: boolean;
      })
    | null
  >(null);
  const [tab, setTab] = useState<TabId>("store");
  const [busy, setBusy] = useState(false);
  const [notifs, setNotifs] = useState<NotificationRecord[]>([]);
  const [notifPage, setNotifPage] = useState(0);
  const [testTo, setTestTo] = useState("");
  const [flwSecretInput, setFlwSecretInput] = useState("");
  const [pesapalSecretInput, setPesapalSecretInput] = useState("");
  const [googleSecretInput, setGoogleSecretInput] = useState("");
  const [metaSecretInput, setMetaSecretInput] = useState("");
  const [whatsappTokenInput, setWhatsappTokenInput] = useState("");
  const [senderTokenInput, setSenderTokenInput] = useState("");
  const [telegramTokenInput, setTelegramTokenInput] = useState("");
  const faviconInputRef = useRef<HTMLInputElement>(null);
  const [faviconCropSrc, setFaviconCropSrc] = useState<string | null>(null);
  const [faviconCropOpen, setFaviconCropOpen] = useState(false);
  const [faviconUploading, setFaviconUploading] = useState(false);

  useEffect(() => {
    Promise.all([fetchAdminSettings(), fetchNotifications().catch(() => [])])
      .then(([s, n]) => {
        setForm(s);
        setNotifs(n as NotificationRecord[]);
        setNotifPage(0);
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load settings"));
  }, []);

  useEffect(() => {
    return () => {
      if (faviconCropSrc?.startsWith("blob:")) URL.revokeObjectURL(faviconCropSrc);
    };
  }, [faviconCropSrc]);

  const onPickFavicon = (file: File | undefined) => {
    if (!file || !form) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error("Image is too large (max 8 MB before crop).");
      return;
    }
    if (faviconCropSrc?.startsWith("blob:")) URL.revokeObjectURL(faviconCropSrc);
    setFaviconCropSrc(URL.createObjectURL(file));
    setFaviconCropOpen(true);
  };

  const onFaviconCropComplete = async (dataUrl: string) => {
    setFaviconUploading(true);
    try {
      const { faviconUrl } = await uploadFavicon({ data: { dataUrl } });
      setForm((prev) => (prev ? { ...prev, faviconUrl } : prev));
      toast.success("Favicon updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Favicon upload failed.");
      throw err;
    } finally {
      setFaviconUploading(false);
    }
  };

  const tabs = useMemo(() => {
    const list: { id: TabId; label: string; icon: typeof Store; hint?: string }[] = [
      { id: "store", label: "Store", icon: Store },
    ];
    if (isAdmin) {
      list.push({ id: "payments", label: "Payments", icon: CreditCard });
      list.push({ id: "signin", label: "Sign-in", icon: KeyRound });
    }
    // Always surface email / Sender.net config for admin-desk users
    list.push({ id: "alerts", label: "Email & alerts", icon: Bell });
    return list;
  }, [isAdmin]);

  const notifPages = Math.max(1, Math.ceil(notifs.length / NOTIF_PAGE_SIZE));
  const pageNotifs = useMemo(() => {
    const start = notifPage * NOTIF_PAGE_SIZE;
    return notifs.slice(start, start + NOTIF_PAGE_SIZE);
  }, [notifs, notifPage]);

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const persist = async (patch: Parameters<typeof saveSettings>[0]["data"], label: string) => {
    setBusy(true);
    try {
      const next = await saveSettings({ data: patch });
      setForm(next);
      toast.success(`${label} saved.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  };

  const copyUri = async (uri: string) => {
    try {
      await navigator.clipboard.writeText(uri);
      toast.success("Redirect URI copied.");
    } catch {
      toast.error("Could not copy.");
    }
  };

  if (!form) {
    return (
      <PortalShell role="admin" title="Settings">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </PortalShell>
    );
  }

  return (
    <PortalShell role="admin" title="Settings">
      <div className="max-w-4xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
              Kitchen control
            </p>
            <h1 className="font-display text-2xl font-medium tracking-tight mt-1">
              How Table Theory runs
            </h1>
          </div>
          <StatusStrip form={form} isAdmin={isAdmin} />
        </div>

        <div className="flex gap-1 p-1 rounded-2xl bg-surface ring-1 ring-hairline overflow-x-auto">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-colors",
                  tab === t.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3.5 opacity-70" />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === "store" && (
          <Panel
            title="Storefront"
            subtitle="Currency, timezone, contacts, COD limits, and Maps for customer tracking."
            busy={busy}
            onSave={() =>
              void persist(
                {
                  currencyCode: form.currencyCode,
                  currencySymbol: form.currencySymbol,
                  currencyDecimals: form.currencyDecimals,
                  timezone: form.timezone,
                  orderCutoffTime: form.orderCutoffTime,
                  acceptingOrders: form.acceptingOrders,
                  merchantCode: form.merchantCode,
                  kitchenPhone: form.kitchenPhone,
                  whatsappPhone: form.whatsappPhone,
                  siteName: form.siteName,
                  instagramUrl: form.instagramUrl,
                  displayFont: form.displayFont,
                  bodyFont: form.bodyFont,
                  requireCallForCodNew: form.requireCallForCodNew,
                  codMaxQuantity: form.codMaxQuantity,
                  googleMapsBrowserKey: form.googleMapsBrowserKey,
                },
                "Store",
              )
            }
          >
            <div className="grid sm:grid-cols-3 gap-3">
              <Field
                label="Currency"
                value={form.currencyCode}
                onChange={(v) => setForm({ ...form, currencyCode: v.toUpperCase() })}
              />
              <Field
                label="Symbol"
                value={form.currencySymbol}
                onChange={(v) => setForm({ ...form, currencySymbol: v })}
              />
              <div>
                <label className={labelClass}>Decimals</label>
                <input
                  type="number"
                  min={0}
                  max={4}
                  value={form.currencyDecimals}
                  onChange={(e) =>
                    setForm({ ...form, currencyDecimals: Number(e.target.value) })
                  }
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Business timezone</label>
              <select
                value={form.timezone}
                onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                className={inputClass}
              >
                {Array.from(
                  new Set([form.timezone, ...commonTimezones()].filter(Boolean)),
                ).map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Used for “today / tomorrow” on meals and order cutoffs. Now:{" "}
                <span className="text-foreground">{formatNowInTimezone(form.timezone)}</span>
              </p>
            </div>
            <div>
              <label className={labelClass}>Today’s order cut-off (HH:mm)</label>
              <input
                type="time"
                value={form.orderCutoffTime}
                onChange={(e) => setForm({ ...form, orderCutoffTime: e.target.value || "10:00" })}
                className={inputClass}
              />
              <p className="mt-1.5 text-xs text-muted-foreground">
                After this time (in the business timezone), today’s plate can no longer be reserved.
                Message copy is editable in CMS.
              </p>
            </div>
            <Field
              label="Site name"
              value={form.siteName}
              onChange={(v) => setForm({ ...form, siteName: v })}
            />

            <div>
              <p className={labelClass}>Favicon</p>
              <p className="text-xs text-muted-foreground mt-1 mb-3">
                Square icon for browser tabs. We crop to 512×512 PNG (1:1). Recommended source at
                least 512×512.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <div className="size-14 rounded-xl ring-1 ring-hairline bg-surface overflow-hidden flex items-center justify-center shrink-0">
                  {form.faviconUrl ? (
                    <img src={form.faviconUrl} alt="" className="size-full object-cover" />
                  ) : (
                    <span className="text-[10px] text-muted-foreground">None</span>
                  )}
                </div>
                <input
                  ref={faviconInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    onPickFavicon(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  type="button"
                  disabled={faviconUploading || busy}
                  onClick={() => faviconInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full ring-1 ring-hairline text-sm font-medium hover:bg-accent/50 disabled:opacity-60"
                >
                  <Upload className="size-4" />
                  {faviconUploading ? "Uploading…" : form.faviconUrl ? "Change favicon" : "Upload favicon"}
                </button>
                {form.faviconUrl ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void persist({ faviconUrl: "" }, "Favicon")}
                    className="text-xs text-muted-foreground underline underline-offset-2"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </div>

            <Field
              label="MoMo merchant code"
              value={form.merchantCode}
              onChange={(v) => setForm({ ...form, merchantCode: v })}
            />
            <div className="grid sm:grid-cols-2 gap-3">
              <Field
                label="Kitchen phone"
                value={form.kitchenPhone}
                onChange={(v) => setForm({ ...form, kitchenPhone: v })}
              />
              <Field
                label="Public WhatsApp"
                value={form.whatsappPhone}
                onChange={(v) => setForm({ ...form, whatsappPhone: v })}
              />
            </div>
            <Field
              label="Instagram URL"
              value={form.instagramUrl}
              onChange={(v) => setForm({ ...form, instagramUrl: v })}
              placeholder="https://www.instagram.com/yourhandle"
            />
            <p className="text-[11px] text-muted-foreground -mt-2">
              Footer Connect links use Public WhatsApp and Instagram URL.
            </p>

            <div className="pt-2 border-t border-hairline space-y-5">
              <div>
                <h3 className="text-sm font-medium">Storefront fonts</h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Headline font for titles and brand; body font for UI and paragraphs. Preview uses
                  live Google Fonts.
                </p>
              </div>
              <FontPreviewLoader displayId={form.displayFont} bodyId={form.bodyFont} />
              <div>
                <p className={labelClass}>Headline / display</p>
                <div className="mt-2 grid sm:grid-cols-2 gap-2 max-h-72 overflow-y-auto pr-1">
                  {DISPLAY_FONTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setForm({ ...form, displayFont: f.id })}
                      className={cn(
                        "text-left rounded-xl px-3.5 py-3 ring-1 transition-colors",
                        form.displayFont === f.id
                          ? "ring-foreground bg-accent"
                          : "ring-hairline hover:ring-foreground/20",
                      )}
                    >
                      <span
                        className="block text-lg leading-tight"
                        style={{ fontFamily: `"${f.family}", sans-serif` }}
                      >
                        Table Theory
                      </span>
                      <span className="block text-[11px] text-muted-foreground mt-1">
                        {f.label} · {f.vibe}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className={labelClass}>Body / UI</p>
                <div className="mt-2 grid sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                  {BODY_FONTS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setForm({ ...form, bodyFont: f.id })}
                      className={cn(
                        "text-left rounded-xl px-3.5 py-3 ring-1 transition-colors",
                        form.bodyFont === f.id
                          ? "ring-foreground bg-accent"
                          : "ring-hairline hover:ring-foreground/20",
                      )}
                    >
                      <span
                        className="block text-sm leading-snug"
                        style={{ fontFamily: `"${f.family}", sans-serif` }}
                      >
                        Reserve a plate for delivery tonight.
                      </span>
                      <span className="block text-[11px] text-muted-foreground mt-1">
                        {f.label} · {f.vibe}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <Toggle
                label="Accepting orders"
                checked={form.acceptingOrders}
                onChange={(v) => setForm({ ...form, acceptingOrders: v })}
              />
              <Toggle
                label="Call notes for first COD"
                checked={form.requireCallForCodNew}
                onChange={(v) => setForm({ ...form, requireCallForCodNew: v })}
              />
            </div>
            <div className="max-w-[10rem]">
              <label className={labelClass}>COD max plates</label>
              <input
                type="number"
                min={1}
                max={20}
                value={form.codMaxQuantity}
                onChange={(e) =>
                  setForm({
                    ...form,
                    codMaxQuantity: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                  })
                }
                className={inputClass}
              />
            </div>
            <Field
              label="Google Maps browser key"
              value={form.googleMapsBrowserKey}
              onChange={(v) => setForm({ ...form, googleMapsBrowserKey: v })}
              placeholder="AIza… (Maps JavaScript API)"
            />
            <p className="text-[11px] text-muted-foreground -mt-2">
              Used on customer order tracking. Restrict the key to your domain in Google Cloud.
            </p>
          </Panel>
        )}

        {tab === "payments" && isAdmin && (
          <div className="space-y-4">
            <Panel
              title="Online payment provider"
              subtitle="Choose which gateway customers use for card / MoMo checkout. Only one is active at a time."
              busy={busy}
              onSave={() =>
                void (async () => {
                  setBusy(true);
                  try {
                    const provider = form.onlinePaymentProvider;
                    const next = await saveSettings({
                      data: {
                        onlinePaymentProvider: provider,
                        // Keep per-gateway enable flags aligned with the selector
                        flutterwaveEnabled: provider === "flutterwave",
                        pesapalEnabled: provider === "pesapal",
                        flutterwavePublicKey: form.flutterwavePublicKey,
                        ...(flwSecretInput.trim()
                          ? { flutterwaveSecretKey: flwSecretInput.trim() }
                          : {}),
                        pesapalConsumerKey: form.pesapalConsumerKey,
                        pesapalEnvironment: form.pesapalEnvironment,
                        ...(pesapalSecretInput.trim()
                          ? { pesapalConsumerSecret: pesapalSecretInput.trim() }
                          : {}),
                      },
                    });
                    setForm(next);
                    setFlwSecretInput("");
                    setPesapalSecretInput("");
                    toast.success("Payments saved.");
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Save failed.");
                  } finally {
                    setBusy(false);
                  }
                })()
              }
            >
              <ReadyBanner
                ready={form.onlinePaymentsReady}
                readyLabel={`Online payments live via ${form.onlinePaymentProvider === "pesapal" ? "Pesapal" : "Flutterwave"}`}
                missingLabel={
                  form.onlinePaymentProvider === "none"
                    ? "Select a provider and save credentials"
                    : form.onlinePaymentProvider === "pesapal"
                      ? "Needs: Pesapal consumer key + secret"
                      : "Needs: Flutterwave secret key"
                }
              />
              <div>
                <label className={labelClass}>Active provider</label>
                <select
                  value={form.onlinePaymentProvider}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      onlinePaymentProvider: e.target.value as AppSettings["onlinePaymentProvider"],
                      flutterwaveEnabled: e.target.value === "flutterwave",
                      pesapalEnabled: e.target.value === "pesapal",
                    })
                  }
                  className={inputClass}
                >
                  <option value="none">Off — no online checkout</option>
                  <option value="flutterwave">Flutterwave</option>
                  <option value="pesapal">Pesapal</option>
                </select>
              </div>

              {form.onlinePaymentProvider === "flutterwave" && (
                <div className="space-y-3 pt-2 border-t border-hairline">
                  <p className="text-[11px] text-muted-foreground">
                    Card and Uganda MoMo via Flutterwave. Paste public + secret keys from your dashboard.
                  </p>
                  <Field
                    label="Public key"
                    value={form.flutterwavePublicKey}
                    onChange={(v) => setForm({ ...form, flutterwavePublicKey: v })}
                    placeholder="FLWPUBK_…"
                  />
                  <SecretField
                    configured={form.flutterwaveSecretConfigured}
                    value={flwSecretInput}
                    onChange={setFlwSecretInput}
                    placeholder="FLWSECK_…"
                  />
                </div>
              )}

              {form.onlinePaymentProvider === "pesapal" && (
                <div className="space-y-3 pt-2 border-t border-hairline">
                  <p className="text-[11px] text-muted-foreground">
                    Card and MoMo via Pesapal API 3.0. Use sandbox keys for testing, live keys for production.
                    IPN is registered automatically on the first checkout using your APP_ORIGIN.
                  </p>
                  <div>
                    <label className={labelClass}>Environment</label>
                    <select
                      value={form.pesapalEnvironment}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          pesapalEnvironment: e.target.value as AppSettings["pesapalEnvironment"],
                        })
                      }
                      className={inputClass}
                    >
                      <option value="sandbox">Sandbox (demo)</option>
                      <option value="live">Live (production)</option>
                    </select>
                  </div>
                  <Field
                    label="Consumer key"
                    value={form.pesapalConsumerKey}
                    onChange={(v) => setForm({ ...form, pesapalConsumerKey: v })}
                    placeholder="Pesapal consumer key"
                  />
                  <SecretField
                    configured={form.pesapalSecretConfigured}
                    value={pesapalSecretInput}
                    onChange={setPesapalSecretInput}
                    placeholder="Pesapal consumer secret"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    IPN URL:{" "}
                    <span className="font-mono text-foreground/80">
                      {typeof window !== "undefined"
                        ? `${window.location.origin}/api/v1/payments/pesapal/ipn`
                        : "/api/v1/payments/pesapal/ipn"}
                    </span>
                    {form.pesapalIpnConfigured ? " · registered" : " · registers on first payment"}
                  </p>
                </div>
              )}
            </Panel>
          </div>
        )}

        {tab === "signin" && isAdmin && (
          <div className="space-y-4">
            <Panel
              title="Google"
              subtitle="Customers need Client ID and Client secret — the enable switch alone is not enough."
              busy={busy}
              onSave={() =>
                void (async () => {
                  setBusy(true);
                  try {
                    const next = await saveSettings({
                      data: {
                        googleAuthEnabled: form.googleAuthEnabled,
                        googleClientId: form.googleClientId,
                        ...(googleSecretInput.trim()
                          ? { googleClientSecret: googleSecretInput.trim() }
                          : {}),
                      },
                    });
                    setForm(next);
                    setGoogleSecretInput("");
                    toast.success("Google sign-in saved.");
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Save failed.");
                  } finally {
                    setBusy(false);
                  }
                })()
              }
            >
              <ReadyBanner
                ready={form.googleAuthReady}
                readyLabel="Google button shows on /account"
                missingLabel="Fill Client ID + Client secret, enable, then Save"
              />
              <Toggle
                label="Enable Google"
                checked={form.googleAuthEnabled}
                onChange={(v) => setForm({ ...form, googleAuthEnabled: v })}
              />
              <Field
                label="Client ID"
                value={form.googleClientId}
                onChange={(v) => setForm({ ...form, googleClientId: v })}
                placeholder="….apps.googleusercontent.com"
              />
              <SecretField
                configured={form.googleSecretConfigured}
                value={googleSecretInput}
                onChange={setGoogleSecretInput}
                placeholder="GOCSPX-…"
              />
              <RedirectRow
                uri={`${origin}/auth/google/callback`}
                onCopy={() => void copyUri(`${origin}/auth/google/callback`)}
              />
            </Panel>

            <Panel
              title="Facebook & Instagram"
              subtitle="One Meta App ID + App secret powers both. Enable each network you want on /account."
              busy={busy}
              onSave={() =>
                void (async () => {
                  setBusy(true);
                  try {
                    const next = await saveSettings({
                      data: {
                        facebookAuthEnabled: form.facebookAuthEnabled,
                        instagramAuthEnabled: form.instagramAuthEnabled,
                        facebookAppId: form.facebookAppId,
                        ...(metaSecretInput.trim()
                          ? { facebookAppSecret: metaSecretInput.trim() }
                          : {}),
                      },
                    });
                    setForm(next);
                    setMetaSecretInput("");
                    toast.success("Meta sign-in saved.");
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Save failed.");
                  } finally {
                    setBusy(false);
                  }
                })()
              }
            >
              <div className="grid sm:grid-cols-2 gap-2">
                <ReadyBanner
                  ready={form.facebookAuthReady}
                  readyLabel="Facebook live"
                  missingLabel="Facebook not ready"
                  compact
                />
                <ReadyBanner
                  ready={form.instagramAuthReady}
                  readyLabel="Instagram live"
                  missingLabel="Instagram not ready"
                  compact
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Toggle
                  label="Enable Facebook"
                  checked={form.facebookAuthEnabled}
                  onChange={(v) => setForm({ ...form, facebookAuthEnabled: v })}
                />
                <Toggle
                  label="Enable Instagram"
                  checked={form.instagramAuthEnabled}
                  onChange={(v) => setForm({ ...form, instagramAuthEnabled: v })}
                />
              </div>
              <Field
                label="Meta App ID"
                value={form.facebookAppId}
                onChange={(v) => setForm({ ...form, facebookAppId: v })}
                placeholder="App ID"
              />
              <SecretField
                configured={form.facebookSecretConfigured}
                value={metaSecretInput}
                onChange={setMetaSecretInput}
                placeholder="App Secret"
              />
              <RedirectRow
                uri={`${origin}/auth/facebook/callback`}
                onCopy={() => void copyUri(`${origin}/auth/facebook/callback`)}
              />
              <RedirectRow
                uri={`${origin}/auth/instagram/callback`}
                onCopy={() => void copyUri(`${origin}/auth/instagram/callback`)}
              />
            </Panel>
          </div>
        )}

        {tab === "alerts" && (
          <div className="grid lg:grid-cols-[minmax(0,1fr)_280px] gap-4">
            <Panel
              title="Order alerts"
              subtitle="WhatsApp and email (Sender.net or webhook) when a plate is reserved."
              busy={busy}
              onSave={() => {
                const nextEmailMode =
                  senderTokenInput.trim() && form.emailMode === "webhook"
                    ? "sender"
                    : form.emailMode;
                void persist(
                  {
                    notifyWhatsappEnabled: form.notifyWhatsappEnabled,
                    notifyEmailEnabled: form.notifyEmailEnabled,
                    notifyOnNewOrder: form.notifyOnNewOrder,
                    notifyCustomerWhatsapp: form.notifyCustomerWhatsapp,
                    notifyTeamWhatsapp: form.notifyTeamWhatsapp,
                    notifyTeamEmail: form.notifyTeamEmail,
                    notifyTeamTelegram: form.notifyTeamTelegram,
                    telegramChatId: form.telegramChatId,
                    ...(telegramTokenInput.trim()
                      ? { telegramBotToken: telegramTokenInput.trim() }
                      : {}),
                    whatsappMode: form.whatsappMode,
                    whatsappWebhookUrl: form.whatsappWebhookUrl,
                    ...(whatsappTokenInput.trim()
                      ? { whatsappApiToken: whatsappTokenInput.trim() }
                      : {}),
                    emailMode: nextEmailMode,
                    emailWebhookUrl: form.emailWebhookUrl,
                    ...(senderTokenInput.trim()
                      ? { senderApiToken: senderTokenInput.trim() }
                      : {}),
                    emailFrom: form.emailFrom,
                    teamNotifyEmail: form.teamNotifyEmail,
                    teamNotifyWhatsapp: form.teamNotifyWhatsapp,
                    whatsappTemplateCustomer: form.whatsappTemplateCustomer,
                    whatsappTemplateTeam: form.whatsappTemplateTeam,
                    emailTemplateSubject: form.emailTemplateSubject,
                    emailTemplateBody: form.emailTemplateBody,
                  },
                  "Alerts",
                ).then(() => {
                  setWhatsappTokenInput("");
                  setSenderTokenInput("");
                  setTelegramTokenInput("");
                });
              }}
            >
              <div className="grid sm:grid-cols-2 gap-2">
                <Toggle
                  label="WhatsApp channel"
                  checked={form.notifyWhatsappEnabled}
                  onChange={(v) => setForm({ ...form, notifyWhatsappEnabled: v })}
                />
                <Toggle
                  label="Email channel"
                  checked={form.notifyEmailEnabled}
                  onChange={(v) => setForm({ ...form, notifyEmailEnabled: v })}
                />
                <Toggle
                  label="On new order"
                  checked={form.notifyOnNewOrder}
                  onChange={(v) => setForm({ ...form, notifyOnNewOrder: v })}
                />
                <Toggle
                  label="Customer WhatsApp"
                  checked={form.notifyCustomerWhatsapp}
                  onChange={(v) => setForm({ ...form, notifyCustomerWhatsapp: v })}
                />
                <Toggle
                  label="Team WhatsApp"
                  checked={form.notifyTeamWhatsapp}
                  onChange={(v) => setForm({ ...form, notifyTeamWhatsapp: v })}
                />
                <Toggle
                  label="Team email"
                  checked={form.notifyTeamEmail}
                  onChange={(v) => setForm({ ...form, notifyTeamEmail: v })}
                />
                <Toggle
                  label="Team Telegram"
                  checked={form.notifyTeamTelegram}
                  onChange={(v) => setForm({ ...form, notifyTeamTelegram: v })}
                />
              </div>
              <div className="rounded-xl bg-surface ring-1 ring-hairline p-4 space-y-3">
                <div>
                  <p className="text-sm font-medium">Telegram kitchen alerts</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Free and instant. Create a bot with @BotFather, add it to your kitchen group,
                    send any message in the group, then open
                    https://api.telegram.org/bot&lt;token&gt;/getUpdates to find the chat id
                    (group ids start with -100).
                  </p>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <SecretField
                    label="Bot token"
                    configured={Boolean(form.telegramBotTokenConfigured)}
                    value={telegramTokenInput}
                    onChange={setTelegramTokenInput}
                    placeholder="123456:ABC…"
                  />
                  <Field
                    label="Chat id"
                    value={form.telegramChatId}
                    onChange={(v) => setForm({ ...form, telegramChatId: v })}
                    placeholder="-1001234567890"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <SelectField
                  label="WhatsApp mode"
                  value={form.whatsappMode}
                  onChange={(v) =>
                    setForm({ ...form, whatsappMode: v as "webhook" | "log_only" })
                  }
                  options={[
                    { value: "webhook", label: "Webhook (live)" },
                    { value: "log_only", label: "Log only" },
                  ]}
                />
                <SelectField
                  label="Email mode"
                  value={form.emailMode}
                  onChange={(v) =>
                    setForm({
                      ...form,
                      emailMode: v as "webhook" | "sender" | "log_only",
                    })
                  }
                  options={[
                    { value: "sender", label: "Sender.net (API)" },
                    { value: "webhook", label: "Custom webhook" },
                    { value: "log_only", label: "Log only" },
                  ]}
                />
              </div>
              <Field
                label="WhatsApp webhook"
                value={form.whatsappWebhookUrl}
                onChange={(v) => setForm({ ...form, whatsappWebhookUrl: v })}
                placeholder="https://…"
              />
              <SecretField
                label="WhatsApp API token"
                configured={Boolean(form.whatsappApiTokenConfigured)}
                value={whatsappTokenInput}
                onChange={setWhatsappTokenInput}
                placeholder="Leave blank to keep existing token"
              />

              <div className="rounded-xl bg-surface ring-1 ring-hairline p-4 space-y-3">
                <div>
                  <p className="text-sm font-medium">Sender.net</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Set Email mode to Sender.net, paste your API access token from Sender → Account
                    settings → API access tokens, and use a From address on a verified domain.
                  </p>
                </div>
                <SecretField
                  label="Sender.net API token"
                  configured={Boolean(form.senderApiTokenConfigured)}
                  value={senderTokenInput}
                  onChange={(v) => {
                    setSenderTokenInput(v);
                    if (v.trim() && form.emailMode !== "sender") {
                      setForm({ ...form, emailMode: "sender" });
                    }
                  }}
                  placeholder="Paste API access token"
                />
                {form.emailMode !== "sender" &&
                  (form.senderApiTokenConfigured || senderTokenInput.trim()) && (
                    <p className="text-[11px] text-amber-800 dark:text-amber-300">
                      Token is saved, but Email mode is not Sender.net. Switch mode to Sender.net
                      (API) and Save, or paste the token again (it will switch automatically).
                    </p>
                  )}
                {form.emailMode === "sender" &&
                  !form.senderApiTokenConfigured &&
                  !senderTokenInput.trim() && (
                    <p className="text-[11px] text-amber-800 dark:text-amber-300">
                      Token required before emails will send.
                    </p>
                  )}
                <p className="text-[11px] text-muted-foreground">
                  From email must use a domain verified in Sender.net (Settings → Domains). Default
                  seed address <span className="font-mono">orders@tabletheory.ug</span> only works
                  after that domain is verified.
                </p>
              </div>

              {form.emailMode === "webhook" && (
                <Field
                  label="Email webhook"
                  value={form.emailWebhookUrl}
                  onChange={(v) => setForm({ ...form, emailWebhookUrl: v })}
                  placeholder="https://…"
                />
              )}
              <div className="grid sm:grid-cols-2 gap-3">
                <Field
                  label="From email"
                  value={form.emailFrom}
                  onChange={(v) => setForm({ ...form, emailFrom: v })}
                  placeholder="orders@yourdomain.com"
                />
                <Field
                  label="Team email"
                  value={form.teamNotifyEmail}
                  onChange={(v) => setForm({ ...form, teamNotifyEmail: v })}
                  placeholder="kitchen@yourdomain.com"
                />
              </div>
              {form.notifyTeamEmail && !form.teamNotifyEmail.trim() && (
                <p className="text-[11px] text-amber-800 dark:text-amber-300">
                  Team email alerts are on, but no Team email address is set. New orders will not
                  email the kitchen until you add one above.
                </p>
              )}
              <Field
                label="Team WhatsApp"
                value={form.teamNotifyWhatsapp}
                onChange={(v) => setForm({ ...form, teamNotifyWhatsapp: v })}
              />
              <details className="rounded-xl bg-surface ring-1 ring-hairline px-4 py-3">
                <summary className="text-sm font-medium cursor-pointer">Message templates</summary>
                <div className="mt-3 space-y-3">
                  <p className="text-[11px] text-muted-foreground font-mono">
                    {"{{name}} {{orderNo}} {{total}} {{phone}} {{meal}} {{payment}} {{address}} {{trackUrl}}"}
                  </p>
                  <TextArea
                    label="Customer WhatsApp"
                    value={form.whatsappTemplateCustomer}
                    onChange={(v) => setForm({ ...form, whatsappTemplateCustomer: v })}
                    rows={2}
                  />
                  <TextArea
                    label="Team WhatsApp"
                    value={form.whatsappTemplateTeam}
                    onChange={(v) => setForm({ ...form, whatsappTemplateTeam: v })}
                    rows={2}
                  />
                  <Field
                    label="Email subject"
                    value={form.emailTemplateSubject}
                    onChange={(v) => setForm({ ...form, emailTemplateSubject: v })}
                  />
                  <TextArea
                    label="Email body"
                    value={form.emailTemplateBody}
                    onChange={(v) => setForm({ ...form, emailTemplateBody: v })}
                    rows={3}
                  />
                </div>
              </details>
              <div className="flex flex-wrap gap-2 items-end">
                <div className="flex-1 min-w-[160px]">
                  <label className={labelClass}>Test recipient</label>
                  <input
                    value={testTo}
                    onChange={(e) => setTestTo(e.target.value)}
                    className={inputClass}
                    placeholder="phone or email"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void sendTest(testTo, "whatsapp", setNotifs, setNotifPage)
                  }
                  className="px-3 py-2.5 rounded-full ring-1 ring-hairline text-xs font-medium"
                >
                  Test WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => void sendTest(testTo, "email", setNotifs, setNotifPage)}
                  className="px-3 py-2.5 rounded-full ring-1 ring-hairline text-xs font-medium"
                >
                  Test email
                </button>
                <button
                  type="button"
                  onClick={() => void sendTest("", "telegram", setNotifs, setNotifPage)}
                  className="px-3 py-2.5 rounded-full ring-1 ring-hairline text-xs font-medium"
                  title="Save the bot token and chat id first"
                >
                  Test Telegram
                </button>
              </div>
            </Panel>

            <aside className="rounded-2xl ring-1 ring-hairline bg-card p-4 space-y-3 h-fit lg:sticky lg:top-24">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">Recent log</h3>
                <span className="text-[10px] text-muted-foreground">{notifs.length}</span>
              </div>
              <div className="space-y-2 max-h-[28rem] overflow-y-auto">
                {pageNotifs.map((n) => (
                  <article
                    key={n.id}
                    className="rounded-xl bg-surface ring-1 ring-hairline px-3 py-2 text-[11px] space-y-0.5"
                  >
                    <div className="flex justify-between gap-2">
                      <span className="capitalize font-medium">{n.channel}</span>
                      <span
                        className={
                          n.status === "sent"
                            ? "text-emerald-700 dark:text-emerald-400"
                            : n.status === "failed"
                              ? "text-destructive"
                              : "text-muted-foreground"
                        }
                      >
                        {n.status}
                      </span>
                    </div>
                    <p className="text-muted-foreground break-all">{n.recipient}</p>
                    {n.errorMessage ? (
                      <p className="text-destructive/90 break-words">{n.errorMessage}</p>
                    ) : null}
                  </article>
                ))}
                {notifs.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-6">No sends yet.</p>
                )}
              </div>
              {notifs.length > NOTIF_PAGE_SIZE && (
                <div className="flex justify-between text-[11px] pt-2 border-t border-hairline">
                  <button
                    type="button"
                    disabled={notifPage <= 0}
                    onClick={() => setNotifPage((p) => Math.max(0, p - 1))}
                    className="disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <span className="text-muted-foreground">
                    {notifPage + 1}/{notifPages}
                  </span>
                  <button
                    type="button"
                    disabled={notifPage >= notifPages - 1}
                    onClick={() => setNotifPage((p) => Math.min(notifPages - 1, p + 1))}
                    className="disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>

      <ImageCropDialog
        open={faviconCropOpen}
        imageSrc={faviconCropSrc}
        onOpenChange={(open) => {
          setFaviconCropOpen(open);
          if (!open && faviconCropSrc?.startsWith("blob:")) {
            URL.revokeObjectURL(faviconCropSrc);
            setFaviconCropSrc(null);
          }
        }}
        onComplete={onFaviconCropComplete}
        title="Crop favicon"
        description="Square (1:1) crop saved at 512×512 PNG for crisp browser tabs and home-screen icons."
        aspect={1}
        cropShape="rect"
        outputSize={512}
        mimeType="image/png"
        quality={0.92}
        applyLabel="Save favicon"
      />
    </PortalShell>
  );
}

async function sendTest(
  testTo: string,
  channel: "whatsapp" | "email" | "telegram",
  setNotifs: (n: NotificationRecord[]) => void,
  setNotifPage: (n: number) => void,
) {
  if (channel !== "telegram" && !testTo.trim()) {
    toast.error("Enter a test recipient.");
    return;
  }
  try {
    await testNotification({ data: { channel, recipient: testTo.trim() } });
    toast.success(`Test ${channel} sent.`);
    setNotifs(await fetchNotifications());
    setNotifPage(0);
  } catch (err) {
    toast.error(err instanceof Error ? err.message : "Test failed.");
    try {
      setNotifs(await fetchNotifications());
      setNotifPage(0);
    } catch {
      /* ignore refresh errors */
    }
  }
}

function StatusStrip({ form, isAdmin }: { form: AppSettings; isAdmin: boolean }) {
  const chips = [
    { ok: form.acceptingOrders, label: form.acceptingOrders ? "Orders on" : "Orders paused" },
  ];
  if (isAdmin) {
    chips.push(
      {
        ok: form.onlinePaymentsReady,
        label: "Pay",
      },
      { ok: form.googleAuthReady, label: "Google" },
      { ok: form.facebookAuthReady, label: "FB" },
      { ok: form.instagramAuthReady, label: "IG" },
    );
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {chips.map((c) => (
        <span
          key={c.label}
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide",
            c.ok
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              : "bg-muted text-muted-foreground",
          )}
        >
          {c.ok ? <CheckCircle2 className="size-3" /> : <CircleAlert className="size-3" />}
          {c.label}
        </span>
      ))}
    </div>
  );
}

function Panel({
  title,
  subtitle,
  children,
  busy,
  onSave,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  busy: boolean;
  onSave: () => void;
}) {
  return (
    <section className="rounded-2xl ring-1 ring-hairline bg-card overflow-hidden">
      <div className="px-5 py-4 border-b border-hairline flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-lg font-medium">{title}</h2>
          <p className="text-xs text-muted-foreground mt-0.5 max-w-xl">{subtitle}</p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={onSave}
          className="shrink-0 px-4 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
        >
          {busy ? "Saving…" : "Save"}
        </button>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </section>
  );
}

function ReadyBanner({
  ready,
  readyLabel,
  missingLabel,
  compact,
}: {
  ready: boolean;
  readyLabel: string;
  missingLabel: string;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs",
        ready
          ? "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
          : "bg-amber-500/10 text-amber-900 dark:text-amber-200",
        compact && "py-2",
      )}
    >
      {ready ? (
        <CheckCircle2 className="size-3.5 mt-0.5 shrink-0" />
      ) : (
        <CircleAlert className="size-3.5 mt-0.5 shrink-0" />
      )}
      <span>{ready ? readyLabel : missingLabel}</span>
    </div>
  );
}

function RedirectRow({ uri, onCopy }: { uri: string; onCopy: () => void }) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-surface ring-1 ring-hairline px-3 py-2">
      <code className="flex-1 text-[10px] font-mono text-foreground break-all">{uri}</code>
      <button
        type="button"
        onClick={onCopy}
        className="shrink-0 p-1.5 rounded-lg hover:bg-background"
        title="Copy"
      >
        <Copy className="size-3.5 text-muted-foreground" />
      </button>
    </div>
  );
}

function SecretField({
  label = "Secret",
  configured,
  value,
  onChange,
  placeholder,
}: {
  label?: string;
  configured: boolean;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const MASK = "••••••••••••••••••••••••";
  const showingMask = configured && !value.trim();

  return (
    <div>
      <label className={labelClass}>{label}</label>
      <input
        type="password"
        value={showingMask ? MASK : value}
        onFocus={() => {
          if (showingMask) onChange("");
        }}
        onChange={(e) => {
          const next = e.target.value;
          if (next === MASK) return;
          onChange(next);
        }}
        placeholder={configured ? "Paste a new token to replace" : placeholder}
        className={inputClass}
        autoComplete="new-password"
      />
      <p className="text-[11px] text-muted-foreground mt-1">
        {configured
          ? "Token saved (hidden). Focus the field and paste a new one to replace it."
          : "Paste once and Save."}
      </p>
    </div>
  );
}

function FontPreviewLoader({ displayId, bodyId }: { displayId: string; bodyId: string }) {
  useEffect(() => {
    const id = "tt-admin-font-preview";
    const href = googleFontsStylesheetUrl(displayId, bodyId);
    let link = document.getElementById(id) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      document.head.appendChild(link);
    }
    link.href = href;
  }, [displayId, bodyId]);
  return null;
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />
    </div>
  );
}

function TextArea({
  label,
  value,
  onChange,
  rows,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows: number;
}) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className={cn(inputClass, "resize-none")}
      />
    </div>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options = [
    { value: "webhook", label: "Webhook (live)" },
    { value: "log_only", label: "Log only" },
  ],
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options?: { value: string; label: string }[];
}) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2.5 text-sm rounded-xl bg-surface ring-1 ring-hairline px-3 py-2.5 cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4"
      />
      {label}
    </label>
  );
}
