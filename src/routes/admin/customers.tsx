import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import {
  fetchCustomerDetail,
  fetchCustomers,
  fetchSettings,
  saveCustomer,
  setCustomerLocks,
} from "@/lib/api/backend.functions";
import type { AppSettings, CustomerDetail, CustomerRecord } from "@/lib/types";
import { formatMoney } from "@/lib/types";
import { toast } from "sonner";
import { Search } from "lucide-react";

export const Route = createFileRoute("/admin/customers")({
  component: AdminCustomers,
});

const adminRoute = getRouteApi("/admin");

type FilterType = "all" | "first_time" | "repeat";

function AdminCustomers() {
  const { user } = adminRoute.useRouteContext();
  const canLock = user.permissions.manageCustomerLocks;
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [filter, setFilter] = useState<FilterType>("all");
  const [q, setQ] = useState("");
  const [detail, setDetail] = useState<CustomerDetail | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [busy, setBusy] = useState(false);

  const reload = async () => {
    const [list, s] = await Promise.all([
      fetchCustomers({ data: { type: filter, q } }),
      fetchSettings(),
    ]);
    setCustomers(list);
    setSettings(s);
  };

  useEffect(() => {
    const t = setTimeout(() => {
      reload().catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load"));
    }, 200);
    return () => clearTimeout(t);
  }, [filter, q]);

  const counts = useMemo(() => {
    if (filter !== "all") return null;
    return {
      first: customers.filter((c) => c.customerType === "first_time").length,
      repeat: customers.filter((c) => c.customerType === "repeat").length,
    };
  }, [customers, filter]);

  const openDetail = async (id: number) => {
    try {
      const d = await fetchCustomerDetail({ data: { id } });
      setDetail(d);
      setName(d.name ?? "");
      setEmail(d.email ?? "");
      setNotes(d.notes ?? "");
      setBlockReason(d.blockedReason ?? "");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load customer.");
    }
  };

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setBusy(true);
    try {
      const updated = await saveCustomer({
        data: { id: detail.id, name, email: email || null, notes },
      });
      setDetail(updated);
      toast.success("Customer updated.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  };

  const togglePrepaid = async () => {
    if (!detail) return;
    try {
      const updated = await setCustomerLocks({
        data: { id: detail.id, forcePrepaid: !detail.forcePrepaid },
      });
      setDetail(updated);
      toast.success(updated?.forcePrepaid ? "Locked to prepayment." : "Prepayment lock removed.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const toggleBlock = async () => {
    if (!detail) return;
    try {
      const updated = await setCustomerLocks({
        data: {
          id: detail.id,
          blocked: !detail.blocked,
          blockedReason: !detail.blocked ? blockReason || "Blocked by manager" : null,
        },
      });
      setDetail(updated);
      toast.success(updated?.blocked ? "Customer blocked." : "Customer unblocked.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  return (
    <PortalShell role="admin" title="Customers">
      <div className="flex flex-col lg:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, phone, or email"
            className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2.5 text-sm"
          />
        </div>
        <div className="flex gap-1 p-1 rounded-xl ring-1 ring-hairline bg-surface">
          {(
            [
              ["all", "All"],
              ["first_time", "First-time"],
              ["repeat", "Repeat"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === value
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
              {counts && value === "first_time" ? ` (${counts.first})` : ""}
              {counts && value === "repeat" ? ` (${counts.repeat})` : ""}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_380px] gap-6 items-start">
        <div className="rounded-2xl ring-1 ring-hairline overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface/80 text-left text-[10px] uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell">Phone</th>
                <th className="px-4 py-3 font-medium">Orders</th>
                <th className="px-4 py-3 font-medium">Spent</th>
                <th className="px-4 py-3 font-medium">Flags</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr
                  key={c.id}
                  onClick={() => openDetail(c.id)}
                  className={`border-t border-hairline hover:bg-surface/40 cursor-pointer ${
                    detail?.id === c.id ? "bg-surface/60" : ""
                  }`}
                >
                  <td className="px-4 py-4">
                    <p className="font-medium">{c.name ?? "Guest"}</p>
                  </td>
                  <td className="px-4 py-4 hidden md:table-cell text-muted-foreground">{c.phone}</td>
                  <td className="px-4 py-4">{c.ordersCount}</td>
                  <td className="px-4 py-4">
                    {settings ? formatMoney(c.totalSpent, settings) : c.totalSpent}
                  </td>
                  <td className="px-4 py-4 space-x-1">
                    <Badge type={c.customerType} />
                    {c.forcePrepaid && <Mini>Prepaid only</Mini>}
                    {c.blocked && <Mini danger>Blocked</Mini>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="rounded-2xl ring-1 ring-hairline bg-card p-5 sticky top-24 space-y-5">
          {!detail ? (
            <p className="text-sm text-muted-foreground">
              Select a customer for history, call logs, patterns, and restrictions.
            </p>
          ) : (
            <>
              <div>
                <div className="flex flex-wrap gap-1 mb-2">
                  <Badge type={detail.customerType} />
                  {detail.forcePrepaid && <Mini>Prepaid only</Mini>}
                  {detail.blocked && <Mini danger>Blocked</Mini>}
                </div>
                <h2 className="font-display text-xl font-medium">{detail.name ?? "Guest"}</h2>
                <p className="text-sm text-muted-foreground">{detail.phone}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <Stat label="Orders" value={String(detail.ordersCount)} />
                <Stat
                  label="Avg order"
                  value={
                    settings
                      ? formatMoney(detail.patterns.avgOrderValue, settings)
                      : String(Math.round(detail.patterns.avgOrderValue))
                  }
                />
                <Stat
                  label="Preferred pay"
                  value={detail.patterns.preferredPayment?.toUpperCase() ?? "—"}
                />
                <Stat label="Cancel rate" value={`${detail.patterns.cancelRate}%`} />
                <Stat
                  label="Days since last"
                  value={
                    detail.patterns.daysSinceLastOrder != null
                      ? String(detail.patterns.daysSinceLastOrder)
                      : "—"
                  }
                />
                <Stat label="MoMo / COD" value={`${detail.paymentBreakdown.momo} / ${detail.paymentBreakdown.cod}`} />
              </div>

              <form onSubmit={onSave} className="space-y-3">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm" />
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Internal notes" rows={2} className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm resize-none" />
                <button type="submit" disabled={busy} className="w-full py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60">
                  {busy ? "Saving…" : "Save profile"}
                </button>
              </form>

              {canLock && (
                <div className="space-y-3 pt-2 border-t border-hairline">
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                    Manager controls
                  </p>
                  <button type="button" onClick={togglePrepaid} className="w-full py-2 rounded-full ring-1 ring-hairline text-xs font-medium">
                    {detail.forcePrepaid ? "Unlock COD (allow cash)" : "Lock to prepayment only"}
                  </button>
                  <input
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="Block reason"
                    className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm"
                  />
                  <button type="button" onClick={toggleBlock} className="w-full py-2 rounded-full ring-1 ring-destructive/40 text-destructive text-xs font-medium">
                    {detail.blocked ? "Unblock customer" : "Block from ordering"}
                  </button>
                </div>
              )}

              <div>
                <h3 className="text-[10px] uppercase tracking-widest text-muted-foreground mb-3">
                  Call log
                </h3>
                <ul className="space-y-2 max-h-40 overflow-y-auto">
                  {detail.callLogs.map((c) => (
                    <li key={c.id} className="rounded-xl ring-1 ring-hairline px-3 py-2 text-xs">
                      <p className="font-medium">{c.staffName ?? "Staff"} · {c.outcome}</p>
                      <p className="text-muted-foreground mt-1">{c.notes}</p>
                      <p className="text-muted-foreground mt-1">{c.createdAt}</p>
                    </li>
                  ))}
                  {detail.callLogs.length === 0 && (
                    <li className="text-muted-foreground text-xs">No calls logged yet.</li>
                  )}
                </ul>
              </div>

              <div>
                <h3 className="text-[10px] uppercase tracking-widest text-muted-foreground mb-3">
                  Order history
                </h3>
                <ul className="space-y-2 max-h-56 overflow-y-auto">
                  {detail.orders.map((o) => (
                    <li key={o.id} className="rounded-xl ring-1 ring-hairline px-3 py-2 text-xs space-y-1">
                      <div className="flex justify-between gap-2">
                        <span className="font-mono">{o.orderNo}</span>
                        <span>{settings ? formatMoney(o.total, settings) : o.total}</span>
                      </div>
                      <p className="text-muted-foreground line-clamp-1">{o.mealTitle}</p>
                      <div className="flex justify-between text-muted-foreground">
                        <span className="capitalize">{o.status.replace(/_/g, " ")} · {o.payment}</span>
                        <span>{o.isNewCustomer ? "First" : "Repeat"}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </aside>
      </div>
    </PortalShell>
  );
}

function Badge({ type }: { type: "first_time" | "repeat" }) {
  return (
    <span
      className={`inline-flex text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full ring-1 ${
        type === "first_time"
          ? "ring-emerald-500/40 text-emerald-700 dark:text-emerald-400"
          : "ring-hairline text-muted-foreground"
      }`}
    >
      {type === "first_time" ? "First-time" : "Repeat"}
    </span>
  );
}

function Mini({ children, danger }: { children: React.ReactNode; danger?: boolean }) {
  return (
    <span
      className={`inline-flex text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full ring-1 ${
        danger ? "ring-destructive/40 text-destructive" : "ring-hairline text-muted-foreground"
      }`}
    >
      {children}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface px-3 py-2">
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="font-medium mt-0.5">{value}</p>
    </div>
  );
}
