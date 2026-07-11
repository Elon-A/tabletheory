import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal/portal-shell";
import {
  fetchAnalytics,
  fetchCatering,
  fetchOrders,
  fetchSettings,
} from "@/lib/api/backend.functions";
import type {
  AnalyticsSnapshot,
  AppSettings,
  CateringEnquiryRecord,
  OrderRecord,
} from "@/lib/types";
import { formatMoney } from "@/lib/types";
import { ArrowRight } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const [analytics, setAnalytics] = useState<AnalyticsSnapshot | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [catering, setCatering] = useState<CateringEnquiryRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  useEffect(() => {
    Promise.all([
      fetchAnalytics(),
      fetchOrders({ data: { status: "live", page: 1, pageSize: 8 } }),
      fetchCatering({ data: { status: "open", page: 1, pageSize: 8 } }),
      fetchSettings(),
    ])
      .then(([a, o, c, s]) => {
        setAnalytics(a);
        setOrders(o.orders.slice(0, 4));
        setCatering(c.enquiries);
        setSettings(s);
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load dashboard"));
  }, []);

  const newCatering = catering.filter((c) => c.status === "new").length;

  return (
    <PortalShell role="admin" title="Dashboard">
      <div className="flex flex-wrap items-center gap-3 mb-8">
        <span
          className={`inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest px-3 py-1 rounded-full ring-1 ${
            settings?.acceptingOrders
              ? "ring-emerald-500/30 text-emerald-700 dark:text-emerald-400"
              : "ring-destructive/30 text-destructive"
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${settings?.acceptingOrders ? "bg-emerald-500" : "bg-destructive"}`}
          />
          {settings?.acceptingOrders ? "Accepting orders" : "Orders paused"}
        </span>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <StatCard
          label="Today's revenue"
          value={
            settings && analytics
              ? formatMoney(analytics.todayRevenue, settings)
              : "—"
          }
        />
        <StatCard label="Pending orders" value={analytics?.pendingOrders ?? "—"} />
        <StatCard label="New catering" value={newCatering} hint={`${catering.length} total`} />
        <StatCard
          label="Repeat rate"
          value={analytics ? `${analytics.retention.repeatRate}%` : "—"}
        />
      </div>

      <div className="grid lg:grid-cols-[1fr_280px] gap-8">
        <div className="rounded-2xl bg-card ring-1 ring-hairline p-6">
          <h2 className="font-display text-lg font-medium mb-6">Weekly sales</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.salesByDay ?? []}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-hairline" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar
                  dataKey="revenue"
                  fill="currentColor"
                  className="text-foreground"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="font-display text-lg font-medium">Quick links</h2>
          {[
            { to: "/admin/orders", label: "Manage orders" },
            { to: "/admin/catering", label: "Catering enquiries" },
            { to: "/admin/meals", label: "Upload today's meal" },
            { to: "/admin/settings", label: "Currency & settings" },
            { to: "/admin/analytics", label: "View analytics" },
          ].map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="flex items-center justify-between rounded-xl ring-1 ring-hairline px-4 py-3 text-sm font-medium hover:ring-foreground/20 transition-all"
            >
              {link.label}
              <ArrowRight className="size-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </div>

      <section className="mt-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-medium">Recent catering</h2>
          <Link to="/admin/catering" className="text-xs font-medium text-muted-foreground hover:text-foreground">
            View all
          </Link>
        </div>
        <div className="rounded-2xl ring-1 ring-hairline overflow-hidden mb-10">
          <table className="w-full text-sm">
            <thead className="bg-surface/80 text-left text-[10px] uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Enquiry</th>
                <th className="px-4 py-3 font-medium hidden sm:table-cell">Contact</th>
                <th className="px-4 py-3 font-medium">Event</th>
                <th className="px-4 py-3 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {catering.slice(0, 4).map((c) => (
                <tr key={c.id} className="border-t border-hairline">
                  <td className="px-4 py-3 font-mono text-xs">{c.enquiryNo}</td>
                  <td className="px-4 py-3 hidden sm:table-cell">{c.contactName}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {c.eventDate} · {c.guests} guests
                  </td>
                  <td className="px-4 py-3 text-right capitalize">{c.status}</td>
                </tr>
              ))}
              {catering.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-muted-foreground">
                    No catering enquiries yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="font-display text-lg font-medium mb-4">Recent orders</h2>
        <div className="rounded-2xl ring-1 ring-hairline overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface/80 text-left text-[10px] uppercase tracking-widest text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium hidden sm:table-cell">Customer</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-hairline">
                  <td className="px-4 py-3 font-mono text-xs">{o.orderNo}</td>
                  <td className="px-4 py-3 hidden sm:table-cell">{o.customerName}</td>
                  <td className="px-4 py-3 capitalize text-muted-foreground">
                    {o.status.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {settings ? formatMoney(o.total, settings) : o.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </PortalShell>
  );
}
