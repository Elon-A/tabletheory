import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import {
  fetchRiderBoard,
  riderDeliverOrder,
  riderPickupOrder,
  riderPingLocation,
  riderTakeOrder,
} from "@/lib/api/backend.functions";
import type { DeliveryOrderRecord } from "@/lib/types";
import { formatMoney, statusLabel } from "@/lib/types";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Banknote,
  Bike,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Navigation,
  PackageCheck,
  Phone,
  Search,
} from "lucide-react";

export const Route = createFileRoute("/rider/")({
  component: RiderDesk,
});

const riderRoute = getRouteApi("/rider");

const moneySettings = {
  currencyCode: "UGX",
  currencySymbol: "USh",
  currencyDecimals: 0,
} as const;

type Tab = "road" | "kitchen" | "done";

const DONE_PAGE = 25;

function RiderDesk() {
  const { user } = riderRoute.useRouteContext();
  const [tab, setTab] = useState<Tab>("road");
  const [available, setAvailable] = useState<DeliveryOrderRecord[]>([]);
  const [active, setActive] = useState<DeliveryOrderRecord[]>([]);
  const [recent, setRecent] = useState<DeliveryOrderRecord[]>([]);
  const [recentTotal, setRecentTotal] = useState(0);
  const [recentPage, setRecentPage] = useState(1);
  const [counts, setCounts] = useState({ kitchen: 0, road: 0, mine: 0, done: 0 });
  const [q, setQ] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [trackingId, setTrackingId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setQDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    setRecentPage(1);
  }, [qDebounced]);

  const load = useCallback(async () => {
    try {
      const board = await fetchRiderBoard({
        data: {
          recentPage: tab === "done" ? recentPage : 1,
          recentPageSize: DONE_PAGE,
          q: tab === "done" && qDebounced ? qDebounced : undefined,
        },
      });
      setAvailable(board.available);
      setActive(board.active);
      setRecent(board.recent);
      setRecentTotal(board.recentTotal);
      setCounts(board.counts);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load board.");
    }
  }, [tab, recentPage, qDebounced]);

  useEffect(() => {
    void load();
    const t = window.setInterval(() => void load(), 15000);
    return () => window.clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!trackingId || !navigator.geolocation) return;
    const watch = navigator.geolocation.watchPosition(
      (pos) => {
        void riderPingLocation({
          data: {
            orderId: trackingId,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          },
        }).catch(() => undefined);
      },
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [trackingId]);

  const onRoad = useMemo(
    () => active.filter((o) => o.status === "out_for_delivery"),
    [active],
  );

  useEffect(() => {
    setTrackingId(onRoad[0]?.id ?? null);
  }, [onRoad]);

  const allOrders = useMemo(() => {
    const map = new Map<number, DeliveryOrderRecord>();
    for (const o of [...available, ...active, ...recent]) map.set(o.id, o);
    return map;
  }, [available, active, recent]);

  const selected = selectedId != null ? (allOrders.get(selectedId) ?? null) : null;

  const run = async (orderId: number, fn: () => Promise<unknown>, ok: string) => {
    setBusyId(orderId);
    try {
      await fn();
      toast.success(ok);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    } finally {
      setBusyId(null);
    }
  };

  const donePages = Math.max(1, Math.ceil(recentTotal / DONE_PAGE));

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "road", label: "On the road", count: counts.road },
    { id: "kitchen", label: "Kitchen", count: counts.kitchen },
    { id: "done", label: "Delivered", count: counts.done },
  ];

  return (
    <PortalShell role="rider" title={`Rider · ${user.name}`}>
      <div className="max-w-3xl space-y-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Delivery</p>
          <h1 className="font-display text-2xl font-medium mt-1">Your board</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Active runs stay large. Kitchen queue and history stay compact — tap a row for
            details.
          </p>
        </div>

        {onRoad.length > 0 && (
          <div className="rounded-2xl bg-emerald-500/10 ring-1 ring-emerald-500/25 px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Navigation className="size-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <p className="text-sm font-medium truncate">
                {onRoad.length} run{onRoad.length === 1 ? "" : "s"} in transit
                {trackingId ? " · GPS on" : ""}
              </p>
            </div>
            {tab !== "road" && (
              <button
                type="button"
                onClick={() => setTab("road")}
                className="shrink-0 text-xs font-medium text-emerald-800 dark:text-emerald-300"
              >
                View
              </button>
            )}
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => {
            const activeTab = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-medium transition-colors ${
                  activeTab
                    ? "bg-primary text-primary-foreground"
                    : "ring-1 ring-hairline text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.id === "road" && <Navigation className="size-3.5" />}
                {t.id === "kitchen" && <Bike className="size-3.5" />}
                {t.id === "done" && <PackageCheck className="size-3.5" />}
                {t.label}
                <span className={`tabular-nums ${activeTab ? "opacity-80" : ""}`}>{t.count}</span>
              </button>
            );
          })}
        </div>

        {tab === "road" && (
          <div className="space-y-3">
            {onRoad.length === 0 && (
              <Empty
                title="Nothing on the road"
                hint="Pick up a plate from the Kitchen tab to start a run."
              />
            )}
            {onRoad.map((o) => (
              <ActiveRunCard
                key={o.id}
                order={o}
                tracking={trackingId === o.id}
                busy={busyId === o.id}
                onDeliver={() =>
                  void run(
                    o.id,
                    () => riderDeliverOrder({ data: { orderId: o.id } }),
                    "Delivered. Nice work.",
                  )
                }
              />
            ))}
          </div>
        )}

        {tab === "kitchen" && (
          <div className="rounded-2xl ring-1 ring-hairline overflow-hidden bg-card">
            {available.length === 0 ? (
              <Empty title="Kitchen is clear" hint="No confirmed plates waiting for pickup." />
            ) : (
              <ul className="divide-y divide-hairline">
                {available.map((o) => {
                  const mine = o.riderId === user.id;
                  const taken = Boolean(o.riderId && o.riderId !== user.id);
                  return (
                    <li key={o.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(o.id)}
                        className="w-full text-left px-4 py-3 hover:bg-surface/80 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-medium">{o.orderNo}</span>
                              <PayChip order={o} />
                              {mine && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-800 dark:text-sky-300">
                                  Yours
                                </span>
                              )}
                            </div>
                            <p className="text-sm mt-1 truncate">
                              {o.customerName} · {o.quantity}× {o.mealTitle}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5 truncate flex items-center gap-1">
                              <MapPin className="size-3 shrink-0" />
                              {o.address}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-sm font-medium tabular-nums">
                              {formatMoney(o.total, moneySettings)}
                            </p>
                            {taken ? (
                              <p className="text-[10px] text-muted-foreground mt-1">Taken</p>
                            ) : (
                              <p className="text-[10px] text-muted-foreground mt-1">Tap</p>
                            )}
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {tab === "done" && (
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search delivered orders…"
                className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2.5 text-sm"
              />
            </div>

            <div className="rounded-2xl ring-1 ring-hairline overflow-hidden bg-card">
              {recent.length === 0 ? (
                <Empty
                  title="No deliveries yet"
                  hint={qDebounced ? "Nothing matches that search." : "Completed runs show up here."}
                />
              ) : (
                <ul className="divide-y divide-hairline">
                  {recent.map((o) => (
                    <li key={o.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(o.id)}
                        className="w-full text-left px-4 py-3 hover:bg-surface/80 transition-colors opacity-90"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs">{o.orderNo}</span>
                              <PayChip order={o} muted />
                            </div>
                            <p className="text-sm mt-1 truncate">{o.customerName}</p>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              {o.deliveredAt
                                ? new Date(o.deliveredAt).toLocaleString()
                                : statusLabel(o.status)}
                            </p>
                          </div>
                          <p className="text-sm tabular-nums shrink-0">
                            {formatMoney(o.total, moneySettings)}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-hairline bg-surface/40">
                <p className="text-xs text-muted-foreground">
                  {recentTotal.toLocaleString()} total · page {recentPage}/{donePages}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={recentPage <= 1}
                    onClick={() => setRecentPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium ring-1 ring-hairline disabled:opacity-40"
                  >
                    <ChevronLeft className="size-3.5" /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={recentPage >= donePages}
                    onClick={() => setRecentPage((p) => p + 1)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium ring-1 ring-hairline disabled:opacity-40"
                  >
                    Next <ChevronRight className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <Sheet open={selectedId != null} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto p-0 gap-0">
          {selected && (
            <OrderDetail
              order={selected}
              riderId={user.id}
              busy={busyId === selected.id}
              tracking={trackingId === selected.id}
              onAcceptPickup={() =>
                void run(
                  selected.id,
                  async () => {
                    if (selected.riderId !== user.id) {
                      await riderTakeOrder({ data: { orderId: selected.id } });
                    }
                    await riderPickupOrder({ data: { orderId: selected.id } });
                    setSelectedId(null);
                    setTab("road");
                  },
                  "Out for delivery — location sharing on.",
                )
              }
              onDeliver={() =>
                void run(
                  selected.id,
                  () => riderDeliverOrder({ data: { orderId: selected.id } }),
                  "Delivered. Nice work.",
                ).then(() => setSelectedId(null))
              }
            />
          )}
        </SheetContent>
      </Sheet>
    </PortalShell>
  );
}

function Empty({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="rounded-2xl ring-1 ring-hairline px-6 py-12 text-center bg-card">
      <p className="text-sm font-medium">{title}</p>
      <p className="text-xs text-muted-foreground mt-1">{hint}</p>
    </div>
  );
}

function PayChip({ order, muted }: { order: DeliveryOrderRecord; muted?: boolean }) {
  if (order.payment === "cod") {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${
          muted
            ? "bg-surface ring-1 ring-hairline text-muted-foreground"
            : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
        }`}
      >
        <Banknote className="size-2.5" /> COD
      </span>
    );
  }
  return (
    <span
      className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${
        muted
          ? "bg-surface ring-1 ring-hairline text-muted-foreground"
          : "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
      }`}
    >
      Paid
    </span>
  );
}

function ActiveRunCard({
  order: o,
  tracking,
  busy,
  onDeliver,
}: {
  order: DeliveryOrderRecord;
  tracking: boolean;
  busy: boolean;
  onDeliver: () => void;
}) {
  const isCod = o.payment === "cod";
  const amount = formatMoney(o.total, moneySettings);

  return (
    <article className="rounded-2xl ring-1 ring-hairline bg-card p-4 space-y-3">
      <div className="flex justify-between gap-3">
        <div>
          <p className="font-mono text-sm font-medium">{o.orderNo}</p>
          <p className="text-sm mt-0.5">
            {o.mealTitle} · {o.quantity} plate{o.quantity === 1 ? "" : "s"}
          </p>
        </div>
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground h-fit">
          {tracking ? "GPS on" : statusLabel(o.status)}
        </span>
      </div>

      {isCod ? (
        <div className="rounded-xl px-4 py-3 bg-amber-500/15 ring-1 ring-amber-500/40">
          <div className="flex items-start gap-2.5">
            <Banknote className="size-5 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-800 dark:text-amber-300">
                Cash on delivery · collect
              </p>
              <p className="font-display text-2xl font-medium tracking-tight mt-0.5">{amount}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl px-4 py-3 bg-emerald-500/10 ring-1 ring-emerald-500/25">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-800 dark:text-emerald-300">
            Prepaid · do not collect cash
          </p>
          <p className="text-sm mt-1">Total {amount}</p>
        </div>
      )}

      <p className="text-xs text-muted-foreground flex items-start gap-1.5">
        <MapPin className="size-3.5 mt-0.5 shrink-0" />
        <span>{o.address}</span>
      </p>
      <p className="text-xs flex items-center gap-1.5">
        <Phone className="size-3.5 text-muted-foreground" />
        {o.customerName} · {o.phone}
      </p>

      <button
        type="button"
        disabled={busy}
        onClick={onDeliver}
        className="w-full px-4 py-3 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
      >
        {busy
          ? "Working…"
          : isCod
            ? `Delivered · collected ${amount}`
            : "Mark delivered"}
      </button>
    </article>
  );
}

function OrderDetail({
  order: o,
  riderId,
  busy,
  tracking,
  onAcceptPickup,
  onDeliver,
}: {
  order: DeliveryOrderRecord;
  riderId: number;
  busy: boolean;
  tracking: boolean;
  onAcceptPickup: () => void;
  onDeliver: () => void;
}) {
  const isCod = o.payment === "cod";
  const amount = formatMoney(o.total, moneySettings);
  const takenByOther = Boolean(o.riderId && o.riderId !== riderId);
  const canPickup = o.status === "confirmed" && !takenByOther;
  const canDeliver = o.status === "out_for_delivery" && o.riderId === riderId;

  return (
    <div className="flex flex-col min-h-full">
      <SheetHeader className="p-6 pb-4 border-b border-hairline text-left space-y-1">
        <SheetTitle className="font-mono text-base">{o.orderNo}</SheetTitle>
        <SheetDescription className="text-foreground font-medium text-base">
          {o.customerName}
        </SheetDescription>
        <p className="text-sm text-muted-foreground">
          {statusLabel(o.status)}
          {tracking ? " · GPS sharing" : ""}
        </p>
      </SheetHeader>

      <div className="p-6 space-y-4 flex-1">
        {isCod ? (
          <div className="rounded-xl px-4 py-3 bg-amber-500/15 ring-1 ring-amber-500/40">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-800 dark:text-amber-300">
              COD · collect at door
            </p>
            <p className="font-display text-2xl font-medium mt-1">{amount}</p>
          </div>
        ) : (
          <div className="rounded-xl px-4 py-3 bg-emerald-500/10 ring-1 ring-emerald-500/25">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-800 dark:text-emerald-300">
              Prepaid · no cash
            </p>
            <p className="text-sm mt-1">{amount}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 text-sm">
          <Meta label="Meal" value={`${o.quantity}× ${o.mealTitle}`} />
          <Meta label="Phone" value={o.phone} />
          <Meta label="Area" value={o.locationName || "—"} />
          <Meta
            label="Delivered"
            value={o.deliveredAt ? new Date(o.deliveredAt).toLocaleString() : "—"}
          />
        </div>

        <div>
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Address</p>
          <p className="text-sm mt-1 leading-relaxed flex items-start gap-1.5">
            <MapPin className="size-3.5 mt-0.5 shrink-0 text-muted-foreground" />
            {o.address}
          </p>
        </div>

        {takenByOther && (
          <p className="text-sm text-muted-foreground">Assigned to {o.riderName}</p>
        )}

        {canPickup && (
          <button
            type="button"
            disabled={busy}
            onClick={onAcceptPickup}
            className="w-full px-4 py-3 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
          >
            {busy
              ? "Working…"
              : o.riderId === riderId
                ? "I've got the food"
                : "Accept run & pick up"}
          </button>
        )}

        {canDeliver && (
          <button
            type="button"
            disabled={busy}
            onClick={onDeliver}
            className="w-full px-4 py-3 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
          >
            {busy
              ? "Working…"
              : isCod
                ? `Delivered · collected ${amount}`
                : "Mark delivered"}
          </button>
        )}
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="mt-0.5 break-words">{value}</p>
    </div>
  );
}
