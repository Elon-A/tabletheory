import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { fetchSettings } from "@/lib/api/backend.functions";
import { fetchPublicTracking } from "@/lib/api/features.functions";
import type { PublicOrderTracking } from "@/lib/services/tracking.server";
import { BrandLockup } from "@/components/table-theory/brand-lockup";
import { ThemeToggle } from "@/components/table-theory/theme-toggle";
import { OrderTrackingView } from "@/components/table-theory/order-tracking-view";
import { Toaster } from "@/components/ui/sonner";

/** Guest-friendly tracking: /track/TT-ABCDE?t=<signed token> (link sent by email/WhatsApp). */
export const Route = createFileRoute("/track/$orderNo")({
  validateSearch: (search: Record<string, unknown>) => ({
    t: typeof search.t === "string" ? search.t : "",
  }),
  head: () => ({
    meta: [
      { title: "Track your order" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PublicTrackPage,
});

function PublicTrackPage() {
  const { orderNo } = Route.useParams();
  const { t } = Route.useSearch();
  const [order, setOrder] = useState<PublicOrderTracking | null>(null);
  const [mapsKey, setMapsKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [next, settings] = await Promise.all([
        fetchPublicTracking({ data: { orderNo, token: t } }),
        fetchSettings(),
      ]);
      setOrder(next);
      setMapsKey(settings.googleMapsBrowserKey || "");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load tracking.");
    } finally {
      setLoading(false);
    }
  }, [orderNo, t]);

  useEffect(() => {
    if (!t) {
      setError(
        "This tracking link is incomplete. Open the full link from your message.",
      );
      setLoading(false);
      return;
    }
    void load();
  }, [load, t]);

  const status = order?.status;
  useEffect(() => {
    if (!status || status === "delivered" || status === "cancelled") return;
    const timer = window.setInterval(() => void load(), 10_000);
    return () => window.clearInterval(timer);
  }, [load, status]);

  // Rating links end in #rate — scroll there once the form renders.
  useEffect(() => {
    if (order?.status === "delivered" && window.location.hash === "#rate") {
      document
        .getElementById("rate")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [order?.status]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-6 py-5 border-b border-hairline flex items-center justify-between">
        <BrandLockup />
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            to="/"
            className="text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Menu
          </Link>
        </div>
      </header>

      <div className="flex-1 max-w-lg mx-auto w-full px-6 py-10 space-y-6">
        {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {!loading && error && (
          <div className="rounded-2xl bg-surface ring-1 ring-hairline p-5 text-sm space-y-2">
            <p className="font-medium">We couldn't open this order</p>
            <p className="text-muted-foreground">{error}</p>
          </div>
        )}
        {order && (
          <OrderTrackingView
            order={order}
            mapsKey={mapsKey}
            ratingToken={t}
            existingRating={order.rating}
            onRated={() => toast.success("Thank you!")}
          />
        )}
      </div>
      <Toaster position="top-center" />
    </div>
  );
}
