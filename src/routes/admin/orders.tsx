import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { NewOrderAlerts } from "@/components/portal/new-order-alerts";
import { useEffect, useMemo, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import {
  assignOrderRider,
  confirmOrderCall,
  confirmOrderPayment,
  fetchOrders,
  fetchRiders,
  fetchSettings,
  handoffOrderToRider,
  saveSettings,
  setOrderStatus,
} from "@/lib/api/backend.functions";
import type { AppSettings, DeliveryOrderRecord, OrderStatus } from "@/lib/types";
import { allowedNextStatuses, formatMoney, statusLabel } from "@/lib/types";
import { DEFAULT_TIMEZONE, todayInTimezone } from "@/lib/datetime";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  CheckCircle2,
  CircleDashed,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";

export const Route = createFileRoute("/admin/orders")({
  component: AdminOrders,
});

const adminRoute = getRouteApi("/admin");

type StatusFilter =
  | "live"
  | "attention"
  | "all"
  | "pending"
  | "confirmed"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

type PaymentFilter = "all" | "cod" | "momo" | "card";

const PAGE_SIZE = 25;

const tabs: { id: StatusFilter; label: string }[] = [
  { id: "attention", label: "Needs action" },
  { id: "live", label: "Live" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "out_for_delivery", label: "Out" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
  { id: "all", label: "All" },
];

function AdminOrders() {
  const { user } = adminRoute.useRouteContext();
  const isManager = user.permissions.isManager;
  const [orders, setOrders] = useState<DeliveryOrderRecord[]>([]);
  const [riders, setRiders] = useState<{ id: number; name: string }[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [filter, setFilter] = useState<StatusFilter>("attention");
  const [payment, setPayment] = useState<PaymentFilter>("all");
  const [serviceDate, setServiceDate] = useState("");
  const [q, setQ] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [callNotes, setCallNotes] = useState<Record<number, string>>({});
  const [assignPick, setAssignPick] = useState<Record<number, number>>({});

  useEffect(() => {
    const t = setTimeout(() => setQDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    setPage(1);
  }, [filter, payment, serviceDate, qDebounced]);

  const reload = async () => {
    setLoading(true);
    try {
      const [list, s, r] = await Promise.all([
        fetchOrders({
          data: {
            status: filter,
            payment,
            serviceDate: serviceDate || undefined,
            q: qDebounced || undefined,
            page,
            pageSize: PAGE_SIZE,
          },
        }),
        fetchSettings(),
        fetchRiders().catch(() => []),
      ]);
      setOrders(list.orders as DeliveryOrderRecord[]);
      setTotal(list.total);
      setCounts(list.counts);
      setSettings(s);
      setRiders(r);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload().catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load orders"));
  }, [filter, payment, serviceDate, qDebounced, page]);

  const selected = useMemo(
    () => orders.find((o) => o.id === selectedId) ?? null,
    [orders, selectedId],
  );

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const updateStatus = async (id: number, status: OrderStatus, override = false) => {
    try {
      await setOrderStatus({
        data: { id, status, overrideCallRequirement: override },
      });
      toast.success("Order status updated.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const logCall = async (orderId: number) => {
    const notes = (callNotes[orderId] ?? "").trim();
    try {
      await confirmOrderCall({ data: { orderId, notes, outcome: "confirmed" } });
      toast.success("Call logged — order can now be confirmed.");
      setCallNotes((prev) => ({ ...prev, [orderId]: "" }));
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not log call.");
    }
  };

  const markPaid = async (orderId: number) => {
    try {
      await confirmOrderPayment({ data: { orderId } });
      toast.success("Payment confirmed.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not mark payment.");
    }
  };

  const today = todayInTimezone(settings?.timezone ?? DEFAULT_TIMEZONE);

  return (
    <PortalShell role="admin" title="Orders">
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Switch
              checked={settings?.acceptingOrders ?? true}
              onCheckedChange={async (v) => {
                try {
                  const next = await saveSettings({ data: { acceptingOrders: v } });
                  setSettings(next);
                  toast.message(v ? "New orders enabled" : "New orders paused");
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Could not update.");
                }
              }}
            />
            <span className="text-sm">
              {settings?.acceptingOrders ? "Accepting new orders" : "Not accepting new orders"}
            </span>
            <NewOrderAlerts onNew={() => void reload().catch(() => undefined)} />
          </div>
          <p className="text-sm text-muted-foreground">
            {total.toLocaleString()} match{total === 1 ? "" : "es"}
            {loading ? " · loading…" : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const count = counts[tab.id];
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "ring-1 ring-hairline text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
                {typeof count === "number" && (
                  <span
                    className={`tabular-nums ${active ? "opacity-80" : "text-muted-foreground"}`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search order #, name, phone, address…"
              className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2.5 text-sm"
            />
          </div>
          <select
            value={payment}
            onChange={(e) => setPayment(e.target.value as PaymentFilter)}
            className="rounded-xl border border-input bg-background px-3 py-2.5 text-sm"
          >
            <option value="all">All payments</option>
            <option value="cod">Cash on delivery</option>
            <option value="momo">Mobile Money</option>
            <option value="card">Card / online</option>
          </select>
          <div className="flex gap-2">
            <input
              type="date"
              value={serviceDate}
              onChange={(e) => setServiceDate(e.target.value)}
              className="rounded-xl border border-input bg-background px-3 py-2.5 text-sm"
            />
            <button
              type="button"
              onClick={() => setServiceDate(today)}
              className="px-3 py-2 rounded-xl text-xs font-medium ring-1 ring-hairline"
            >
              Today
            </button>
            {serviceDate && (
              <button
                type="button"
                onClick={() => setServiceDate("")}
                className="px-3 py-2 rounded-xl text-xs font-medium ring-1 ring-hairline text-muted-foreground"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl ring-1 ring-hairline overflow-hidden bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-[10px] uppercase tracking-widest text-muted-foreground">
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell">Customer</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium hidden lg:table-cell">Pay</th>
                <th className="px-4 py-3 font-medium hidden sm:table-cell">Service</th>
                <th className="px-4 py-3 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const flags = rowFlags(o);
                const active = selectedId === o.id;
                return (
                  <tr
                    key={o.id}
                    onClick={() => setSelectedId(o.id)}
                    className={`border-b border-hairline last:border-0 cursor-pointer transition-colors ${
                      active ? "bg-primary/5" : "hover:bg-surface/80"
                    }`}
                  >
                    <td className="px-4 py-3 align-top">
                      <p className="font-mono text-xs">{o.orderNo}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 md:hidden">
                        {o.customerName}
                      </p>
                      {flags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {flags.map((f) => (
                            <span
                              key={f.label}
                              className={`text-[10px] px-1.5 py-0.5 rounded ${f.className}`}
                            >
                              {f.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top hidden md:table-cell">
                      <p className="font-medium leading-tight">{o.customerName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{o.phone}</p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <span className="inline-flex text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ring-1 ring-hairline">
                        {statusLabel(o.status)}
                      </span>
                      {o.riderName && (
                        <p className="text-[11px] text-muted-foreground mt-1 truncate max-w-[9rem]">
                          {o.riderName}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top hidden lg:table-cell">
                      <PaymentChip order={o} />
                    </td>
                    <td className="px-4 py-3 align-top hidden sm:table-cell text-muted-foreground">
                      <p>{o.serviceDate}</p>
                      <p className="text-[11px] mt-0.5">
                        {o.quantity}× {o.mealTitle}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top text-right font-medium tabular-nums whitespace-nowrap">
                      {settings ? formatMoney(o.total, settings) : o.total}
                    </td>
                  </tr>
                );
              })}
              {!loading && orders.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center text-sm text-muted-foreground">
                    No orders match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-hairline bg-surface/40">
          <p className="text-xs text-muted-foreground">
            Page {page} of {pageCount}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium ring-1 ring-hairline disabled:opacity-40"
            >
              <ChevronLeft className="size-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= pageCount}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium ring-1 ring-hairline disabled:opacity-40"
            >
              Next <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      <Sheet open={selectedId != null} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-lg overflow-y-auto p-0 gap-0"
        >
          {selected && settings && (
            <OrderDetailPanel
              order={selected}
              settings={settings}
              isManager={isManager}
              riders={riders}
              callNotes={callNotes[selected.id] ?? ""}
              assignPick={assignPick[selected.id] ?? selected.riderId ?? ""}
              onCallNotes={(v) => setCallNotes((p) => ({ ...p, [selected.id]: v }))}
              onAssignPick={(v) => setAssignPick((p) => ({ ...p, [selected.id]: v }))}
              onLogCall={() => logCall(selected.id)}
              onMarkPaid={() => markPaid(selected.id)}
              onUpdateStatus={(status, override) => updateStatus(selected.id, status, override)}
              onAssign={async () => {
                const riderId = assignPick[selected.id] ?? selected.riderId;
                if (!riderId) {
                  toast.error("Pick a rider first.");
                  return;
                }
                try {
                  await assignOrderRider({ data: { orderId: selected.id, riderId } });
                  toast.success("Rider assigned.");
                  await reload();
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Assign failed.");
                }
              }}
              onHandoff={async () => {
                try {
                  await handoffOrderToRider({ data: { orderId: selected.id } });
                  toast.success("Handed to rider — out for delivery.");
                  await reload();
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Handoff failed.");
                }
              }}
            />
          )}
        </SheetContent>
      </Sheet>
    </PortalShell>
  );
}

function rowFlags(o: DeliveryOrderRecord) {
  const flags: { label: string; className: string }[] = [];
  if (o.needsCallBeforeConfirm) {
    flags.push({
      label: "Call",
      className: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
    });
  }
  if ((o.payment === "momo" || o.payment === "card") && !o.paymentReceived) {
    flags.push({
      label: "Unpaid",
      className: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
    });
  }
  if (o.status === "confirmed" && !o.riderId) {
    flags.push({
      label: "No rider",
      className: "bg-sky-500/10 text-sky-800 dark:text-sky-300",
    });
  }
  if (o.isNewCustomer) {
    flags.push({
      label: "New",
      className: "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
    });
  }
  return flags;
}

function PaymentChip({ order }: { order: DeliveryOrderRecord }) {
  if (order.payment === "cod") {
    return <span className="text-xs text-muted-foreground">COD</span>;
  }
  const label = order.payment === "card" ? "Card" : "MoMo";
  if (order.paymentReceived) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="size-3.5" /> {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400">
      <CircleDashed className="size-3.5" /> {label}
    </span>
  );
}

function OrderDetailPanel({
  order: o,
  settings,
  isManager,
  riders,
  callNotes,
  assignPick,
  onCallNotes,
  onAssignPick,
  onLogCall,
  onMarkPaid,
  onUpdateStatus,
  onAssign,
  onHandoff,
}: {
  order: DeliveryOrderRecord;
  settings: AppSettings;
  isManager: boolean;
  riders: { id: number; name: string }[];
  callNotes: string;
  assignPick: number | "";
  onCallNotes: (v: string) => void;
  onAssignPick: (v: number) => void;
  onLogCall: () => void;
  onMarkPaid: () => void;
  onUpdateStatus: (status: OrderStatus, override?: boolean) => void;
  onAssign: () => void;
  onHandoff: () => void;
}) {
  const nextStatuses = allowedNextStatuses(o.status, { isManager });
  const prepaid = o.payment === "momo" || o.payment === "card";

  return (
    <div className="flex flex-col min-h-full">
      <SheetHeader className="p-6 pb-4 border-b border-hairline text-left space-y-1">
        <SheetTitle className="font-mono text-base">{o.orderNo}</SheetTitle>
        <SheetDescription className="text-foreground font-medium text-base">
          {o.customerName}
        </SheetDescription>
        <p className="text-sm text-muted-foreground">
          {statusLabel(o.status)} · {settings ? formatMoney(o.total, settings) : o.total}
        </p>
      </SheetHeader>

      <div className="p-6 space-y-5 flex-1">
        {prepaid && (
          <div
            className={`rounded-xl p-4 flex flex-col gap-3 ring-1 ${
              o.paymentReceived
                ? "bg-emerald-500/5 ring-emerald-500/30"
                : "bg-amber-500/5 ring-amber-500/30"
            }`}
          >
            <div className="flex items-start gap-3">
              {o.paymentReceived ? (
                <CheckCircle2 className="size-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <CircleDashed className="size-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-sm font-medium">
                  {o.payment === "card" ? "Online" : "Mobile Money"} —{" "}
                  {o.paymentReceived ? "Confirmed" : "Not confirmed"}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {o.paymentReceived
                    ? o.paymentReceivedAt
                      ? `Marked paid ${new Date(o.paymentReceivedAt).toLocaleString()}`
                      : "Payment is on record"
                    : "Confirm once funds are received."}
                </p>
              </div>
            </div>
            {!o.paymentReceived && isManager && (
              <button
                type="button"
                onClick={onMarkPaid}
                className="self-start px-4 py-2 rounded-full bg-emerald-600 text-white text-xs font-medium"
              >
                Confirm payment received
              </button>
            )}
          </div>
        )}

        {o.payment === "cod" && (
          <div className="rounded-xl bg-surface ring-1 ring-hairline px-4 py-3 text-sm">
            <span className="font-medium">Cash on delivery</span>
            <span className="text-muted-foreground"> — collect at the door</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 text-sm">
          <Detail label="Meal" value={o.mealTitle} />
          <Detail label="Service day" value={o.serviceDate} />
          <Detail
            label="Plates"
            value={`${o.quantity} × ${formatMoney(o.unitPrice, settings)}`}
          />
          <Detail label="Phone" value={o.phone} />
          <Detail label="Delivery" value={o.address} />
          <Detail
            label="Placed"
            value={o.placedAt ? new Date(o.placedAt).toLocaleString() : "—"}
          />
          {o.promoCode && <Detail label="Promo" value={o.promoCode} />}
          {o.discountAmount > 0 && (
            <Detail label="Discount" value={formatMoney(o.discountAmount, settings)} />
          )}
        </div>

        {o.notes && (
          <div className="rounded-xl bg-surface ring-1 ring-hairline px-4 py-3">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Customer comment
            </p>
            <p className="text-sm mt-1 leading-relaxed">{o.notes}</p>
          </div>
        )}

        {(o.needsCallBeforeConfirm ||
          (!o.callConfirmed && o.payment === "cod" && o.isNewCustomer)) && (
          <div className="rounded-xl bg-amber-500/5 ring-1 ring-amber-500/20 p-4 space-y-3">
            <p className="text-xs text-amber-800 dark:text-amber-300">
              First-time COD — call the customer and log notes before confirming.
            </p>
            <textarea
              value={callNotes}
              onChange={(e) => onCallNotes(e.target.value)}
              placeholder="Call notes…"
              rows={2}
              className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={onLogCall}
              className="px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-medium"
            >
              Log call confirmation
            </button>
          </div>
        )}

        {o.callNotes && (
          <p className="text-xs text-muted-foreground border-l-2 border-hairline pl-3">
            Call notes: {o.callNotes}
          </p>
        )}

        {(o.status === "confirmed" || o.status === "out_for_delivery") && (
          <div className="rounded-xl bg-surface ring-1 ring-hairline p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Rider handoff
            </p>
            <p className="text-xs text-muted-foreground">
              {o.payment === "cod" ? (
                <>
                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                    COD — collect {formatMoney(o.total, settings)}
                  </span>
                  {" · "}
                </>
              ) : (
                <>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    Prepaid — no cash
                  </span>
                  {" · "}
                </>
              )}
              {o.riderName ? `Assigned to ${o.riderName}` : "Assign a rider, then hand off."}
            </p>
            <div className="flex flex-wrap gap-2 items-center">
              <select
                value={assignPick}
                onChange={(e) => onAssignPick(Number(e.target.value))}
                className="rounded-xl border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Select rider…</option>
                {riders.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="px-3 py-2 rounded-full text-xs font-medium ring-1 ring-hairline"
                onClick={onAssign}
              >
                Assign
              </button>
              {o.riderId && o.status === "confirmed" && (
                <button
                  type="button"
                  className="px-3 py-2 rounded-full text-xs font-medium bg-primary text-primary-foreground"
                  onClick={onHandoff}
                >
                  Hand food to rider
                </button>
              )}
            </div>
          </div>
        )}

        <div className="border-t border-hairline pt-4 space-y-3">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Move order forward
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-primary text-primary-foreground capitalize">
              {statusLabel(o.status)}
            </span>
            {nextStatuses.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onUpdateStatus(s)}
                className="px-3 py-1 rounded-full text-xs font-medium capitalize ring-1 ring-hairline text-muted-foreground hover:text-foreground hover:ring-foreground/30 transition-colors"
              >
                → {statusLabel(s)}
              </button>
            ))}
            {nextStatuses.length === 0 && (
              <span className="text-xs text-muted-foreground self-center">
                {o.status === "delivered" ? "Delivered — final" : "No further steps"}
              </span>
            )}
            {o.needsCallBeforeConfirm && isManager && (
              <button
                type="button"
                onClick={() => onUpdateStatus("confirmed", true)}
                className="px-3 py-1 rounded-full text-xs font-medium ring-1 ring-amber-500/40 text-amber-700 dark:text-amber-400"
              >
                Manager override confirm
              </button>
            )}
            {prepaid &&
              !o.paymentReceived &&
              o.status === "pending" &&
              isManager &&
              nextStatuses.includes("confirmed") && (
                <button
                  type="button"
                  onClick={() => onUpdateStatus("confirmed", true)}
                  className="px-3 py-1 rounded-full text-xs font-medium ring-1 ring-amber-500/40 text-amber-700 dark:text-amber-400"
                >
                  Confirm without payment mark
                </button>
              )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-foreground/90 break-words">{value}</p>
    </div>
  );
}
