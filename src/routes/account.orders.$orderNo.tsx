import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  fetchMyOrderTracking,
  fetchSettings,
  getCurrentCustomer,
} from "@/lib/api/backend.functions";
import type { DeliveryOrderRecord } from "@/lib/types";
import { fetchMyTrackingToken } from "@/lib/api/features.functions";
import { OrderTrackingView } from "@/components/table-theory/order-tracking-view";
import { BrandLockup } from "@/components/table-theory/brand-lockup";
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
  const [ratingToken, setRatingToken] = useState<string | null>(null);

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

  const delivered = order?.status === "delivered";
  useEffect(() => {
    if (!delivered || ratingToken) return;
    fetchMyTrackingToken({ data: { orderNo } })
      .then((r) => setRatingToken(r.token))
      .catch(() => undefined);
  }, [delivered, orderNo, ratingToken]);

  useEffect(() => {
    if (!order) return;
    if (order.status === "delivered" || order.status === "cancelled") return;
    const t = window.setInterval(() => void load(), 8000);
    return () => window.clearInterval(t);
  }, [load, order?.status, order]);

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
            All orders
          </Link>
        </div>
      </header>

      <div className="flex-1 max-w-lg mx-auto w-full px-6 py-10 space-y-6">
        {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {order && (
          <OrderTrackingView order={order} mapsKey={mapsKey} ratingToken={ratingToken} />
        )}
      </div>
      <Toaster position="top-center" />
    </div>
  );
}
