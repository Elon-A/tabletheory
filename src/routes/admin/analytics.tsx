import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell, StatCard } from "@/components/portal/portal-shell";
import { fetchAnalytics, fetchSettings } from "@/lib/api/backend.functions";
import type { AnalyticsSnapshot, AppSettings } from "@/lib/types";
import { formatMoney } from "@/lib/types";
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
import { toast } from "sonner";

export const Route = createFileRoute("/admin/analytics")({
  component: AdminAnalytics,
});

function AdminAnalytics() {
  const [analytics, setAnalytics] = useState<AnalyticsSnapshot | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  useEffect(() => {
    Promise.all([fetchAnalytics(), fetchSettings()])
      .then(([a, s]) => {
        setAnalytics(a);
        setSettings(s);
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load analytics"));
  }, []);

  const weekTotal = analytics?.salesByDay.reduce((s, d) => s + d.revenue, 0) ?? 0;
  const weekOrders = analytics?.salesByDay.reduce((s, d) => s + d.orders, 0) ?? 0;

  return (
    <PortalShell role="admin" title="Analytics">
      <div className="grid sm:grid-cols-3 gap-4 mb-10">
        <StatCard
          label="Week revenue"
          value={settings ? formatMoney(weekTotal, settings) : "—"}
        />
        <StatCard label="Week orders" value={weekOrders} />
        <StatCard
          label="Retention"
          value={analytics ? `${analytics.retention.repeatRate}%` : "—"}
          hint={
            analytics
              ? `${analytics.retention.returning} returning · ${analytics.retention.newCustomers} new`
              : undefined
          }
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="rounded-2xl ring-1 ring-hairline bg-card p-6">
          <h2 className="font-display text-lg font-medium mb-4">Daily sales</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.salesByDay ?? []}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-hairline" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar
                  dataKey="orders"
                  fill="currentColor"
                  className="text-foreground"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl ring-1 ring-hairline bg-card p-6">
          <h2 className="font-display text-lg font-medium mb-4">Payment methods</h2>
          <div className="h-56 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={analytics?.paymentBreakdown ?? []}
                  dataKey="value"
                  nameKey="method"
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                >
                  {(analytics?.paymentBreakdown ?? []).map((entry, i) => (
                    <Cell
                      key={entry.method}
                      fill={i === 0 ? "currentColor" : "oklch(0.5 0.006 60 / 0.4)"}
                      className={i === 0 ? "text-foreground" : ""}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="flex justify-center gap-6 text-xs text-muted-foreground mt-2">
            {(analytics?.paymentBreakdown ?? []).map((p) => (
              <li key={p.method}>
                {p.method}: {p.value}%
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-8 rounded-2xl ring-1 ring-hairline bg-card p-6">
        <h2 className="font-display text-lg font-medium mb-4">Popular meals</h2>
        <div className="space-y-3">
          {(analytics?.popularMeals ?? []).map((m) => (
            <div key={m.name} className="flex items-center gap-4">
              <span className="text-sm w-36 shrink-0 truncate">{m.name}</span>
              <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-foreground rounded-full"
                  style={{
                    width: `${
                      analytics?.popularMeals[0]
                        ? (m.orders / analytics.popularMeals[0].orders) * 100
                        : 0
                    }%`,
                  }}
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
