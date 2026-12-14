import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  fetchLocations,
  fetchSettings,
  getCurrentCustomer,
} from "@/lib/api/backend.functions";
import {
  fetchMyMealPlans,
  saveMyMealPlan,
  toggleMyMealPlan,
} from "@/lib/api/features.functions";
import type { MealPlanRecord } from "@/lib/services/operations.server";
import type { AppSettings, DeliveryLocationRecord } from "@/lib/types";
import { WEEKDAYS, weekdayNames } from "@/lib/weekdays";
import { BrandLockup } from "@/components/table-theory/brand-lockup";
import { ThemeToggle } from "@/components/table-theory/theme-toggle";
import { Toaster } from "@/components/ui/sonner";

export const Route = createFileRoute("/account/plans")({
  beforeLoad: async () => {
    const customer = await getCurrentCustomer();
    if (!customer) throw redirect({ to: "/account" });
    return { customer };
  },
  head: () => ({ meta: [{ title: "Weekly meal plan" }] }),
  component: PlansPage,
});

const inputClass =
  "mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm";

type Draft = {
  id?: number;
  weekdays: number[];
  quantity: number;
  locationId: number | "";
  addressDetail: string;
  payment: "momo" | "cod";
  notes: string;
};

const emptyDraft: Draft = {
  weekdays: [1, 2, 3, 4, 5],
  quantity: 1,
  locationId: "",
  addressDetail: "",
  payment: "momo",
  notes: "",
};

function PlansPage() {
  const [plans, setPlans] = useState<MealPlanRecord[]>([]);
  const [locations, setLocations] = useState<DeliveryLocationRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetchMyMealPlans(),
      fetchLocations({ data: { activeOnly: true } }),
      fetchSettings(),
    ])
      .then(([p, l, s]) => {
        setPlans(p);
        setLocations(l);
        setSettings(s);
      })
      .catch((e) =>
        toast.error(
          e instanceof Error ? e.message : "Could not load your plans.",
        ),
      )
      .finally(() => setLoading(false));
  }, []);

  const toggleDay = (d: number) => {
    if (!draft) return;
    const has = draft.weekdays.includes(d);
    setDraft({
      ...draft,
      weekdays: has
        ? draft.weekdays.filter((x) => x !== d)
        : [...draft.weekdays, d].sort(),
    });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    if (!draft.locationId) {
      toast.error("Choose a delivery area.");
      return;
    }
    setBusy(true);
    try {
      const next = await saveMyMealPlan({
        data: {
          id: draft.id,
          weekdays: draft.weekdays,
          quantity: draft.quantity,
          locationId: Number(draft.locationId),
          addressDetail: draft.addressDetail.trim(),
          payment: draft.payment,
          notes: draft.notes.trim() || undefined,
        },
      });
      setPlans(next);
      setDraft(null);
      toast.success("Plan saved. We'll place your orders automatically.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save the plan.",
      );
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (p: MealPlanRecord) => {
    try {
      setPlans(
        await toggleMyMealPlan({ data: { id: p.id, active: !p.active } }),
      );
      toast.message(p.active ? "Plan paused." : "Plan resumed.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update the plan.",
      );
    }
  };

  const codMax = settings?.codMaxQuantity ?? 1;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-6 py-5 border-b border-hairline flex items-center justify-between">
        <BrandLockup />
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            to="/account/orders"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Orders
          </Link>
        </div>
      </header>

      <div className="flex-1 max-w-lg mx-auto w-full px-6 py-12 space-y-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            Subscribe
          </p>
          <h1 className="font-display text-3xl font-medium mt-1">
            Weekly meal plan
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Pick your days and we'll reserve that day's plate for you
            automatically, as soon as the kitchen publishes it. Pause any time.
          </p>
        </div>

        {loading && <p className="text-sm text-muted-foreground">Loading…</p>}

        <ul className="space-y-3">
          {plans.map((p) => (
            <li
              key={p.id}
              className={`rounded-2xl ring-1 ring-hairline bg-card p-4 ${p.active ? "" : "opacity-60"}`}
            >
              <div className="flex justify-between gap-3">
                <p className="text-sm font-medium">
                  {weekdayNames(p.weekdays)}
                </p>
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  {p.active ? "Active" : "Paused"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {p.quantity} plate{p.quantity === 1 ? "" : "s"} ·{" "}
                {p.payment === "cod" ? "Cash on delivery" : "Mobile Money"} ·{" "}
                {p.locationName}: {p.addressDetail}
              </p>
              <div className="flex gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => void toggle(p)}
                  className="px-3 py-1.5 rounded-full ring-1 ring-hairline text-xs font-medium"
                >
                  {p.active ? "Pause" : "Resume"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      id: p.id,
                      weekdays: p.weekdays,
                      quantity: p.quantity,
                      locationId: p.locationId,
                      addressDetail: p.addressDetail,
                      payment: p.payment,
                      notes: p.notes ?? "",
                    })
                  }
                  className="px-3 py-1.5 rounded-full ring-1 ring-hairline text-xs font-medium"
                >
                  Edit
                </button>
              </div>
            </li>
          ))}
        </ul>

        {!draft && !loading && (
          <button
            type="button"
            onClick={() => setDraft({ ...emptyDraft })}
            className="w-full rounded-full bg-foreground text-background py-3 text-sm font-medium"
          >
            {plans.length ? "Add another plan" : "Start a weekly plan"}
          </button>
        )}

        {draft && (
          <form
            onSubmit={save}
            className="rounded-2xl ring-1 ring-hairline bg-card p-5 space-y-4"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Days
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {WEEKDAYS.map((d) => {
                  const on = draft.weekdays.includes(d.value);
                  return (
                    <button
                      key={d.value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleDay(d.value)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium ring-1 ${
                        on
                          ? "bg-foreground text-background ring-foreground"
                          : "ring-hairline text-muted-foreground"
                      }`}
                    >
                      {d.short}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Plates
                <input
                  type="number"
                  min={1}
                  max={draft.payment === "cod" ? codMax : 20}
                  value={draft.quantity}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      quantity: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={inputClass}
                />
              </label>
              <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                Payment
                <select
                  value={draft.payment}
                  onChange={(e) => {
                    const payment = e.target.value as "momo" | "cod";
                    setDraft({
                      ...draft,
                      payment,
                      quantity:
                        payment === "cod"
                          ? Math.min(draft.quantity, codMax)
                          : draft.quantity,
                    });
                  }}
                  className={inputClass}
                >
                  <option value="momo">Mobile Money</option>
                  <option value="cod">Cash on delivery</option>
                </select>
              </label>
            </div>

            <label className="block text-xs font-medium uppercase tracking-widest text-muted-foreground">
              Delivery area
              <select
                value={draft.locationId}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    locationId: e.target.value ? Number(e.target.value) : "",
                  })
                }
                className={inputClass}
                required
              >
                <option value="">Choose…</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium uppercase tracking-widest text-muted-foreground">
              Address details
              <input
                value={draft.addressDetail}
                onChange={(e) =>
                  setDraft({ ...draft, addressDetail: e.target.value })
                }
                placeholder="Office, floor, landmark…"
                required
                minLength={3}
                maxLength={255}
                className={inputClass}
              />
            </label>
            <label className="block text-xs font-medium uppercase tracking-widest text-muted-foreground">
              Notes for the kitchen (optional)
              <input
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                maxLength={255}
                className={inputClass}
              />
            </label>
            {draft.payment === "momo" && (
              <p className="text-xs text-muted-foreground">
                Each order shows up under your orders with the MoMo payment
                reference. The kitchen confirms it once your payment arrives.
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={busy || draft.weekdays.length === 0}
                className="flex-1 rounded-full bg-foreground text-background py-2.5 text-sm font-medium disabled:opacity-50"
              >
                {busy ? "Saving…" : "Save plan"}
              </button>
              <button
                type="button"
                onClick={() => setDraft(null)}
                className="px-4 rounded-full ring-1 ring-hairline text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
      <Toaster position="top-center" />
    </div>
  );
}
