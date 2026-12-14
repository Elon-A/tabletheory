import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { PortalShell, StatCard } from "@/components/portal/portal-shell";
import {
  adminToggleMealPlan,
  fetchAllMealPlans,
  runMealPlansNow,
} from "@/lib/api/features.functions";
import type { MealPlanRecord } from "@/lib/services/operations.server";
import { weekdayNames } from "@/lib/weekdays";

export const Route = createFileRoute("/admin/plans")({
  component: AdminPlans,
});

function AdminPlans() {
  const [plans, setPlans] = useState<MealPlanRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);

  const load = useCallback(async () => {
    try {
      setPlans(await fetchAllMealPlans());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load plans.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const runNow = async () => {
    setRunning(true);
    try {
      const runs = await runMealPlansNow();
      const created = runs.reduce((n, r) => n + r.created, 0);
      const failed = runs.reduce((n, r) => n + r.failed, 0);
      const notes = runs.flatMap((r) =>
        r.messages.map((m) => `${r.date}: ${m}`),
      );
      toast.success(
        `Created ${created} order(s)${failed ? `, ${failed} failed` : ""}.`,
        {
          description: notes.slice(0, 4).join("\n") || undefined,
          duration: 10_000,
        },
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Run failed.");
    } finally {
      setRunning(false);
    }
  };

  const toggle = async (p: MealPlanRecord) => {
    try {
      setPlans(
        await adminToggleMealPlan({ data: { id: p.id, active: !p.active } }),
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update plan.",
      );
    }
  };

  const active = plans.filter((p) => p.active);
  const platesPerWeek = active.reduce(
    (n, p) => n + p.quantity * p.weekdays.length,
    0,
  );

  return (
    <PortalShell role="admin" title="Weekly plans">
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="Active plans" value={active.length} />
        <StatCard
          label="Plates / week"
          value={platesPerWeek}
          hint="from active plans"
        />
        <div className="rounded-2xl bg-card ring-1 ring-hairline p-5 flex flex-col justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Orders are created automatically every 30 minutes for today (before
            cut-off) and tomorrow, once that day's plate is published. Never
            duplicates.
          </p>
          <button
            type="button"
            disabled={running}
            onClick={() => void runNow()}
            className="px-4 py-2 rounded-full bg-foreground text-background text-xs font-medium disabled:opacity-50"
          >
            {running ? "Running…" : "Run now"}
          </button>
        </div>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {!loading && plans.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No plans yet. Customers create them from their account → Weekly plan.
        </p>
      )}

      <ul className="space-y-2">
        {plans.map((p) => (
          <li
            key={p.id}
            className={`rounded-2xl ring-1 ring-hairline bg-card p-4 flex flex-wrap gap-3 items-center justify-between ${
              p.active ? "" : "opacity-60"
            }`}
          >
            <div className="min-w-0">
              <p className="text-sm font-medium">
                {p.customerName ?? `Customer #${p.customerId}`}{" "}
                {p.phone && (
                  <a
                    href={`tel:${p.phone}`}
                    className="text-xs text-muted-foreground ml-1"
                  >
                    {p.phone}
                  </a>
                )}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {weekdayNames(p.weekdays)} · {p.quantity} plate
                {p.quantity === 1 ? "" : "s"} · {p.payment.toUpperCase()} ·{" "}
                {p.locationName ?? "—"}: {p.addressDetail}
              </p>
              {p.notes && <p className="text-xs italic mt-0.5">{p.notes}</p>}
            </div>
            <button
              type="button"
              onClick={() => void toggle(p)}
              className="px-3 py-1.5 rounded-full ring-1 ring-hairline text-xs font-medium"
            >
              {p.active ? "Pause" : "Resume"}
            </button>
          </li>
        ))}
      </ul>
    </PortalShell>
  );
}
