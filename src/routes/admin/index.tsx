import { createFileRoute, Link } from "@tanstack/react-router";
import { PortalShell, StatCard } from "@/components/portal/portal-shell";
import {
  mockOrders,
  ordersAcceptingNew,
  retentionStats,
  salesByDay,
} from "@/lib/admin-data";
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

export const Route = createFileRoute("/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const pending = mockOrders.filter((o) => o.status === "pending").length;
  const todayRevenue = salesByDay[1]?.revenue ?? 0;

  return (
    <PortalShell role="admin" title="Dashboard">
      <div className="flex flex-wrap items-center gap-3 mb-8">
        <span
          className={`inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest px-3 py-1 rounded-full ring-1 ${
            ordersAcceptingNew
              ? "ring-emerald-500/30 text-emerald-700 dark:text-emerald-400"
              : "ring-destructive/30 text-destructive"
          }`}
        >
          <span
            className={`size-1.5 rounded-full ${ordersAcceptingNew ? "bg-emerald-500" : "bg-destructive"}`}
          />
          {ordersAcceptingNew ? "Accepting orders" : "Orders paused"}
        </span>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <StatCard label="Today's revenue" value={`$${todayRevenue}`} hint="Tuesday service" />
        <StatCard label="Pending orders" value={pending} />
        <StatCard label="New customers (week)" value={retentionStats.newCustomers} />
        <StatCard label="Repeat rate" value={`${retentionStats.repeatRate}%`} />
      </div>

      <div className="grid lg:grid-cols-[1fr_280px] gap-8">
        <div className="rounded-2xl bg-card ring-1 ring-hairline p-6">
          <h2 className="font-display text-lg font-medium mb-6">Weekly sales</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesByDay}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-hairline" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="revenue" fill="currentColor" className="text-foreground" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="font-display text-lg font-medium">Quick links</h2>
          {[
            { to: "/admin/orders", label: "Manage orders" },
            { to: "/admin/meals", label: "Upload today's meal" },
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
              {mockOrders.slice(0, 4).map((o) => (
                <tr key={o.id} className="border-t border-hairline">
                  <td className="px-4 py-3 font-mono text-xs">{o.orderNo}</td>
                  <td className="px-4 py-3 hidden sm:table-cell">{o.customerName}</td>
                  <td className="px-4 py-3 capitalize text-muted-foreground">{o.status.replace(/_/g, " ")}</td>
                  <td className="px-4 py-3 text-right">${o.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </PortalShell>
  );
}
