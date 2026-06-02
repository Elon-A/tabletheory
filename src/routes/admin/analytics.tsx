import { createFileRoute } from "@tanstack/react-router";
import { PortalShell, StatCard } from "@/components/portal/portal-shell";
import {
  paymentBreakdown,
  popularMeals,
  retentionStats,
  salesByDay,
} from "@/lib/admin-data";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export const Route = createFileRoute("/admin/analytics")({
  component: AdminAnalytics,
});

function AdminAnalytics() {
  const weekTotal = salesByDay.reduce((s, d) => s + d.revenue, 0);
  const weekOrders = salesByDay.reduce((s, d) => s + d.orders, 0);

  return (
    <PortalShell role="admin" title="Analytics">
      <div className="grid sm:grid-cols-3 gap-4 mb-10">
        <StatCard label="Week revenue" value={`$${weekTotal}`} />
        <StatCard label="Week orders" value={weekOrders} />
        <StatCard
          label="Retention"
          value={`${retentionStats.repeatRate}%`}
          hint={`${retentionStats.returning}% returning · ${retentionStats.newCustomers}% new`}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="rounded-2xl ring-1 ring-hairline bg-card p-6">
          <h2 className="font-display text-lg font-medium mb-4">Daily sales</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesByDay}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-hairline" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="orders" fill="currentColor" className="text-foreground" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl ring-1 ring-hairline bg-card p-6">
          <h2 className="font-display text-lg font-medium mb-4">Payment methods</h2>
          <div className="h-56 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={paymentBreakdown} dataKey="value" nameKey="method" cx="50%" cy="50%" innerRadius={50} outerRadius={80}>
                  {paymentBreakdown.map((entry, i) => (
                    <Cell key={entry.method} fill={i === 0 ? "currentColor" : "oklch(0.5 0.006 60 / 0.4)"} className={i === 0 ? "text-foreground" : ""} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="flex justify-center gap-6 text-xs text-muted-foreground mt-2">
            {paymentBreakdown.map((p) => (
              <li key={p.method}>
                {p.method}: {p.value}%
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-8 rounded-2xl ring-1 ring-hairline bg-card p-6">
        <h2 className="font-display text-lg font-medium mb-4">Popular meals (all time)</h2>
        <div className="space-y-3">
          {popularMeals.map((m) => (
            <div key={m.name} className="flex items-center gap-4">
              <span className="text-sm w-36 shrink-0">{m.name}</span>
              <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-foreground rounded-full"
                  style={{ width: `${(m.orders / popularMeals[0].orders) * 100}%` }}
                />
              </div>
              <span className="text-xs text-muted-foreground w-12 text-right">{m.orders}</span>
            </div>
          ))}
        </div>
      </div>
    </PortalShell>
  );
}
