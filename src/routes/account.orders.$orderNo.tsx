import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  fetchMyOrderTracking,
  fetchSettings,
  getCurrentCustomer,
} from "@/lib/api/backend.functions";
import type { DeliveryOrderRecord } from "@/lib/types";
import { statusLabel } from "@/lib/types";
import { OrderTrackerMap } from "@/components/table-theory/order-tracker-map";
import { ThemeToggle } from "@/components/table-theory/theme-toggle";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

export const Route = createFileRoute("/account/orders/$orderNo")({
  beforeLoad: async () => {
    const customer = await getCurrentCustomer();
    if (!customer) throw redirect({ to: "/account" });
    return { customer };
  },
  component: TrackOrderPage,
});

function TrackOrderPage() {
  const { orderNo } = Route.useParams();
  const [order, setOrder] = useState<DeliveryOrderRecord | null>(null);
  const [mapsKey, setMapsKey] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [{ order: next }, settings] = await Promise.all([
        fetchMyOrderTracking({ data: { orderNo } }),
        fetchSettings(),
      ]);
      setOrder(next);
      setMapsKey(settings.googleMapsBrowserKey || "");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load tracking.");
    } finally {
      setLoading(false);
    }
  }, [orderNo]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!order) return;
    if (order.status === "delivered" || order.status === "cancelled") return;
    const t = window.setInterval(() => void load(), 8000);
    return () => window.clearInterval(t);
  }, [load, order?.status, order]);

  const steps = [
    { key: "pending", label: "Received" },
    { key: "confirmed", label: "Kitchen" },
    { key: "out_for_delivery", label: "On the way" },
    { key: "delivered", label: "Delivered" },
  ] as const;

  const stepIndex = steps.findIndex((s) => s.key === order?.status);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-6 py-5 border-b border-hairline flex items-center justify-between">
        <Link to="/" className="font-display font-semibold tracking-tight text-lg">
          Table Theory
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            to="/account/orders"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            All orders
          </Link>
        </div>
      </header>

      <div className="flex-1 max-w-lg mx-auto w-full px-6 py-10 space-y-6">
        {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {order && (
          <>
            <div>
              <p className="font-mono text-sm text-muted-foreground">{order.orderNo}</p>
              <h1 className="font-display text-3xl font-medium mt-1">
                {statusLabel(order.status)}
              </h1>
              <p className="text-sm text-muted-foreground mt-2">
                {order.mealTitle} · {order.quantity} plate{order.quantity === 1 ? "" : "s"}
              </p>
            </div>

            <ol className="grid grid-cols-4 gap-1">
              {steps.map((s, i) => (
                <li
                  key={s.key}
                  className={`text-center text-[10px] uppercase tracking-wide py-2 rounded-lg ${
                    i <= stepIndex
                      ? "bg-foreground text-background font-medium"
                      : "bg-surface text-muted-foreground"
                  }`}
                >
                  {s.label}
                </li>
              ))}
            </ol>

            <OrderTrackerMap
              apiKey={mapsKey}
              className="h-64"
              destination={{
                lat: order.destinationLat,
                lng: order.destinationLng,
                label: order.locationName || "You",
              }}
              rider={
                order.riderLat != null && order.riderLng != null
                  ? {
                      lat: order.riderLat,
                      lng: order.riderLng,
                      label: order.riderName || "Rider",
                    }
                  : null
              }
            />

            <div className="rounded-2xl ring-1 ring-hairline bg-card p-4 space-y-2 text-sm">
              <p>
                <span className="text-muted-foreground">Deliver to</span>
                <br />
                {order.address}
              </p>
              {order.riderName && (
                <p>
                  <span className="text-muted-foreground">Rider</span>
                  <br />
                  {order.riderName}
                  {order.riderLocationAt
                    ? ` · updated ${new Date(order.riderLocationAt).toLocaleTimeString()}`
                    : ""}
                </p>
              )}
              {!order.riderName && order.status === "confirmed" && (
                <p className="text-muted-foreground text-xs">
                  Kitchen is preparing — a rider will be assigned shortly.
                </p>
              )}
            </div>
          </>
        )}
      </div>
      <Toaster position="top-center" />
    </div>
  );
}
