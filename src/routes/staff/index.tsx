import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { NewOrderAlerts } from "@/components/portal/new-order-alerts";
import { useEffect, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import {
  addOrderNote,
  assignOrderRider,
  claimOrder,
  confirmOrderCall,
  fetchOrderNotes,
  fetchOrders,
  fetchRiders,
  fetchSettings,
  handoffOrderToRider,
  releaseOrder,
  setOrderStatus,
} from "@/lib/api/backend.functions";
import type {
  AppSettings,
  DeliveryOrderRecord,
  OrderStaffNote,
  OrderStatus,
} from "@/lib/types";
import { allowedNextStatuses, formatMoney, statusLabel } from "@/lib/types";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  ChevronLeft,
  ChevronRight,
  Phone,
  Search,
  UserRound,
} from "lucide-react";

export const Route = createFileRoute("/staff/")({
  component: StaffOrders,
});

const staffRoute = getRouteApi("/staff");

type StatusFilter =
  | "pool"
  | "mine"
  | "attention"
  | "live"
  | "all"
  | "pending"
  | "confirmed"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

const PAGE_SIZE = 25;

const tabs: { id: StatusFilter; label: string }[] = [
  { id: "pool", label: "Pool" },
  { id: "mine", label: "Mine" },
  { id: "attention", label: "Needs action" },
  { id: "live", label: "Live" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "out_for_delivery", label: "Out" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
  { id: "all", label: "All" },
];

function StaffOrders() {
  const { user } = staffRoute.useRouteContext();
  const isManager = user.permissions.isManager;
  const [orders, setOrders] = useState<DeliveryOrderRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [riders, setRiders] = useState<{ id: number; name: string }[]>([]);
  const [filter, setFilter] = useState<StatusFilter>("pool");
  const [q, setQ] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<DeliveryOrderRecord | null>(null);
  const [callNotes, setCallNotes] = useState<Record<number, string>>({});
  const [assignPick, setAssignPick] = useState<Record<number, number>>({});
  const [timeline, setTimeline] = useState<OrderStaffNote[]>([]);
  const [noteDraft, setNoteDraft] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setQDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    setPage(1);
  }, [filter, qDebounced]);

  const reload = async () => {
    setLoading(true);
    try {
      const [list, s, r] = await Promise.all([
        fetchOrders({
          data: {
            status: filter,
            q: qDebounced || undefined,
            page,
            pageSize: PAGE_SIZE,
          },
        }),
        fetchSettings(),
        fetchRiders().catch(() => []),
      ]);
      const nextOrders = list.orders as DeliveryOrderRecord[];
      setOrders(nextOrders);
      setTotal(list.total);
      setCounts(list.counts);
      setSettings(s);
      setRiders(r);
      // Keep the open drawer in sync if the order is still on this page
      setSelectedOrder((prev) => {
        if (!prev) return prev;
        return nextOrders.find((o) => o.id === prev.id) ?? prev;
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload().catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load"));
  }, [filter, qDebounced, page]);

  const openOrder = (order: DeliveryOrderRecord) => {
    setSelectedId(order.id);
    setSelectedOrder(order);
  };

  const closeOrder = () => {
    setSelectedId(null);
    setSelectedOrder(null);
  };

  const selected = selectedOrder;

  const loadNotes = async (orderId: number) => {
    const notes = await fetchOrderNotes({ data: { orderId } });
    setTimeline(notes);
  };

  useEffect(() => {
    if (!selectedId) {
      setTimeline([]);
      setNoteDraft("");
      return;
    }
    loadNotes(selectedId).catch(() => setTimeline([]));
  }, [selectedId]);

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const updateStatus = async (id: number, status: OrderStatus) => {
    try {
      await setOrderStatus({ data: { id, status } });
      toast.success("Status updated.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const logCall = async (orderId: number) => {
    try {
      const updated = await confirmOrderCall({
        data: {
          orderId,
          notes: (callNotes[orderId] ?? "").trim(),
          outcome: "confirmed",
        },
      });
      toast.success("Call logged.");
      setCallNotes((p) => ({ ...p, [orderId]: "" }));
      if (updated) setSelectedOrder(updated as DeliveryOrderRecord);
      await reload();
      await loadNotes(orderId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not log call.");
    }
  };

  const saveNote = async (orderId: number) => {
    try {
      const notes = await addOrderNote({ data: { orderId, body: noteDraft } });
      setTimeline(notes);
      setNoteDraft("");
      toast.success("Note added.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save note.");
    }
  };

  const doClaim = async (orderId: number) => {
    try {
      const updated = await claimOrder({ data: { orderId } });
      toast.success("Order assigned to you.");
      if (updated) setSelectedOrder(updated as DeliveryOrderRecord);
      // Move to Mine so the claimed order stays visible in the list
      if (filter === "pool") {
        setFilter("mine");
      } else {
        await reload();
      }
      await loadNotes(orderId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not claim.");
    }
  };

  const doRelease = async (orderId: number) => {
    try {
      const updated = await releaseOrder({ data: { orderId } });
      toast.success("Order returned to the pool.");
      if (updated) setSelectedOrder(updated as DeliveryOrderRecord);
      if (filter === "mine") {
        setFilter("pool");
      } else {
        await reload();
      }
      await loadNotes(orderId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not release.");
    }
  };

  return (
    <PortalShell role="staff" title="Order desk">
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <NewOrderAlerts onNew={() => void reload().catch(() => undefined)} />
          <p className="text-sm text-muted-foreground">
            Claim orders from the pool, keep adding notes, and see who owns each run.
          </p>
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
                  <span className={`tabular-nums ${active ? "opacity-80" : ""}`}>{count}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search order #, name, phone, address…"
            className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2.5 text-sm"
          />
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
                <th className="px-4 py-3 font-medium hidden lg:table-cell">Owner</th>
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
                    onClick={() => openOrder(o)}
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
                      <p className="text-[11px] text-muted-foreground mt-1 lg:hidden truncate max-w-[8rem]">
                        {o.claimedByName ?? "Unclaimed"}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top hidden lg:table-cell">
                      {o.claimedByName ? (
                        <span className="inline-flex items-center gap-1 text-xs">
                          <UserRound className="size-3.5 text-muted-foreground" />
                          {o.claimedByName}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">Pool</span>
                      )}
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

      <Sheet open={selectedId != null} onOpenChange={(open) => !open && closeOrder()}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto p-0 gap-0">
          {selected && settings && (
            <OrderDetail
              order={selected}
              settings={settings}
              staffId={user.id}
              isManager={isManager}
              riders={riders}
              timeline={timeline}
              noteDraft={noteDraft}
              callNotes={callNotes[selected.id] ?? ""}
              assignPick={assignPick[selected.id] ?? selected.riderId ?? ""}
              onNoteDraft={setNoteDraft}
              onCallNotes={(v) => setCallNotes((p) => ({ ...p, [selected.id]: v }))}
              onAssignPick={(v) => setAssignPick((p) => ({ ...p, [selected.id]: v }))}
              onSaveNote={() => saveNote(selected.id)}
              onLogCall={() => logCall(selected.id)}
              onClaim={() => doClaim(selected.id)}
              onRelease={() => doRelease(selected.id)}
              onUpdateStatus={(status) => updateStatus(selected.id, status)}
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
  if (!o.claimedBy) {
    flags.push({
      label: "Pool",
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

function OrderDetail({
  order: o,
  settings,
  staffId,
  isManager,
  riders,
  timeline,
  noteDraft,
  callNotes,
  assignPick,
  onNoteDraft,
  onCallNotes,
  onAssignPick,
  onSaveNote,
  onLogCall,
  onClaim,
  onRelease,
  onUpdateStatus,
  onAssign,
  onHandoff,
}: {
  order: DeliveryOrderRecord;
  settings: AppSettings;
  staffId: number;
  isManager: boolean;
  riders: { id: number; name: string }[];
  timeline: OrderStaffNote[];
  noteDraft: string;
  callNotes: string;
  assignPick: number | "";
  onNoteDraft: (v: string) => void;
  onCallNotes: (v: string) => void;
  onAssignPick: (v: number) => void;
  onSaveNote: () => void;
  onLogCall: () => void;
  onClaim: () => void;
  onRelease: () => void;
  onUpdateStatus: (status: OrderStatus) => void;
  onAssign: () => void;
  onHandoff: () => void;
}) {
  const next = allowedNextStatuses(o.status);
  const prepaid = o.payment === "momo" || o.payment === "card";
  const isMine = o.claimedBy === staffId;
  const unclaimed = !o.claimedBy;
  const canClaim =
    unclaimed && o.status !== "delivered" && o.status !== "cancelled";
  const canTakeOver =
    isManager &&
    o.claimedBy != null &&
    o.claimedBy !== staffId &&
    o.status !== "delivered" &&
    o.status !== "cancelled";

  return (
    <div className="flex flex-col min-h-full">
      <SheetHeader className="p-6 pb-4 border-b border-hairline text-left space-y-1">
        <SheetTitle className="font-mono text-base">{o.orderNo}</SheetTitle>
        <SheetDescription className="text-foreground font-medium text-base">
          {o.customerName}
        </SheetDescription>
        <p className="text-sm text-muted-foreground">
          {statusLabel(o.status)} · {formatMoney(o.total, settings)}
        </p>
      </SheetHeader>

      <div className="p-6 space-y-5 flex-1">
        <div className="rounded-xl bg-surface ring-1 ring-hairline p-4 space-y-3">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Desk owner
          </p>
          <p className="text-sm">
            {o.claimedByName ? (
              <>
                <span className="font-medium">{o.claimedByName}</span>
                {isMine ? " (you)" : ""}
                {o.claimedAt ? (
                  <span className="text-muted-foreground">
                    {" "}
                    · since {new Date(o.claimedAt).toLocaleString()}
                  </span>
                ) : null}
              </>
            ) : (
              <span className="text-muted-foreground">In the pool — claim to own it</span>
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            {canClaim && (
              <button
                type="button"
                onClick={onClaim}
                className="px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-medium"
              >
                Assign to me
              </button>
            )}
            {isMine && (
              <button
                type="button"
                onClick={onRelease}
                className="px-4 py-2 rounded-full text-xs font-medium ring-1 ring-hairline"
              >
                Release to pool
              </button>
            )}
            {canTakeOver && (
              <button
                type="button"
                onClick={onClaim}
                className="px-4 py-2 rounded-full text-xs font-medium ring-1 ring-amber-500/40 text-amber-700 dark:text-amber-400"
              >
                Take over
              </button>
            )}
          </div>
        </div>

        {prepaid && (
          <div
            className={`rounded-xl p-4 ring-1 ${
              o.paymentReceived
                ? "bg-emerald-500/5 ring-emerald-500/30"
                : "bg-amber-500/5 ring-amber-500/30"
            }`}
          >
            <p className="text-sm font-medium">
              {o.payment === "card" ? "Online" : "Mobile Money"} —{" "}
              {o.paymentReceived ? "Confirmed" : "Not confirmed yet"}
            </p>
          </div>
        )}

        {o.payment === "cod" && (
          <div className="rounded-xl bg-surface ring-1 ring-hairline px-4 py-3 text-sm">
            <span className="font-medium">Cash on delivery</span>
            <span className="text-muted-foreground"> — collect at the door</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 text-sm">
          <Meta label="Meal" value={o.mealTitle} />
          <Meta label="Service day" value={o.serviceDate} />
          <Meta
            label="Plates"
            value={`${o.quantity} × ${formatMoney(o.unitPrice, settings)}`}
          />
          <Meta label="Phone" value={o.phone} />
          <Meta label="Delivery" value={o.address} />
          <Meta
            label="Placed"
            value={o.placedAt ? new Date(o.placedAt).toLocaleString() : "—"}
          />
        </div>

        <a
          href={`tel:${o.phone.replace(/\s/g, "")}`}
          className="inline-flex items-center gap-2 text-sm font-medium hover:underline"
        >
          <Phone className="size-4" />
          Call {o.phone}
        </a>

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
              First-time COD — call the customer and log notes before confirming. You can add more
              notes anytime below.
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

        <div className="space-y-3 border-t border-hairline pt-4">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Staff notes
          </p>
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {timeline.length === 0 && (
              <p className="text-xs text-muted-foreground">No staff notes yet.</p>
            )}
            {timeline.map((n) => (
              <div
                key={`${n.id}-${n.createdAt}`}
                className="rounded-xl bg-surface ring-1 ring-hairline px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium">
                    {n.staffName}
                    <span className="text-muted-foreground font-normal">
                      {" "}
                      · {noteKindLabel(n.kind)}
                    </span>
                  </p>
                  <p className="text-[10px] text-muted-foreground whitespace-nowrap">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                <p className="text-sm mt-1 leading-relaxed whitespace-pre-wrap">{n.body}</p>
              </div>
            ))}
          </div>
          <textarea
            value={noteDraft}
            onChange={(e) => onNoteDraft(e.target.value)}
            placeholder="Add another note — address check, quote, kitchen delay…"
            rows={3}
            className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={onSaveNote}
            disabled={noteDraft.trim().length < 2}
            className="px-4 py-2 rounded-full bg-primary text-primary-foreground text-xs font-medium disabled:opacity-40"
          >
            Add note
          </button>
        </div>

        {(o.status === "confirmed" || o.status === "out_for_delivery") && (
          <div className="rounded-xl bg-surface ring-1 ring-hairline p-4 space-y-3">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Rider handoff
            </p>
            <p className="text-xs text-muted-foreground">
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
            {next.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onUpdateStatus(s)}
                className="px-3 py-1 rounded-full text-xs font-medium capitalize ring-1 ring-hairline text-muted-foreground hover:text-foreground"
              >
                → {statusLabel(s)}
              </button>
            ))}
            {next.length === 0 && (
              <span className="text-xs text-muted-foreground self-center">
                {o.status === "delivered" ? "Delivered — final" : "No further steps"}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function noteKindLabel(kind: OrderStaffNote["kind"]) {
  switch (kind) {
    case "call":
      return "call";
    case "claim":
      return "claimed";
    case "release":
      return "released";
    default:
      return "note";
  }
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="mt-0.5 break-words text-foreground/90">{value}</p>
    </div>
  );
}
