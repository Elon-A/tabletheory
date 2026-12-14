import { useState } from "react";
import { toast } from "sonner";
import { submitOrderRating } from "@/lib/api/features.functions";
import type { OrderStatus } from "@/lib/types";
import { statusLabel } from "@/lib/types";
import { OrderTrackerMap } from "./order-tracker-map";

export type TrackingViewOrder = {
  orderNo: string;
  status: OrderStatus;
  mealTitle: string;
  quantity: number;
  address: string;
  locationName: string | null;
  destinationLat: number | null;
  destinationLng: number | null;
  riderName: string | null;
  riderLat: number | null;
  riderLng: number | null;
  riderLocationAt: string | null;
};

const STEPS = [
  { key: "pending", label: "Received" },
  { key: "confirmed", label: "Kitchen" },
  { key: "out_for_delivery", label: "On the way" },
  { key: "delivered", label: "Delivered" },
] as const;

/** Status, progress, live map and delivery details — shared by guest and account tracking. */
export function OrderTrackingView({
  order,
  mapsKey,
  ratingToken,
  existingRating,
  onRated,
}: {
  order: TrackingViewOrder;
  mapsKey: string;
  /** When set and the order is delivered, the customer can rate the plate. */
  ratingToken?: string | null;
  existingRating?: { rating: number; comment: string } | null;
  onRated?: () => void;
}) {
  const stepIndex = STEPS.findIndex((s) => s.key === order.status);
  const cancelled = order.status === "cancelled";

  return (
    <>
      <div>
        <p className="font-mono text-sm text-muted-foreground">
          {order.orderNo}
        </p>
        <h1 className="font-display text-3xl font-medium mt-1 capitalize">
          {statusLabel(order.status)}
        </h1>
        <p className="text-sm text-muted-foreground mt-2">
          {order.mealTitle} · {order.quantity} plate
          {order.quantity === 1 ? "" : "s"}
        </p>
      </div>

      {cancelled ? (
        <p className="rounded-2xl bg-surface ring-1 ring-hairline p-4 text-sm">
          This order was cancelled. If that's unexpected, please call the
          kitchen.
        </p>
      ) : (
        <ol className="grid grid-cols-4 gap-1" aria-label="Order progress">
          {STEPS.map((s, i) => (
            <li
              key={s.key}
              aria-current={i === stepIndex ? "step" : undefined}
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
      )}

      {!cancelled && order.status !== "delivered" && (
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
      )}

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
            Kitchen is preparing. A rider will be assigned shortly.
          </p>
        )}
      </div>

      {order.status === "delivered" && ratingToken && (
        <RatingForm
          orderNo={order.orderNo}
          token={ratingToken}
          existing={existingRating ?? null}
          onRated={onRated}
        />
      )}
    </>
  );
}

function RatingForm({
  orderNo,
  token,
  existing,
  onRated,
}: {
  orderNo: string;
  token: string;
  existing: { rating: number; comment: string } | null;
  onRated?: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ rating: number } | null>(
    existing ? { rating: existing.rating } : null,
  );

  if (done) {
    return (
      <div
        id="rate"
        className="rounded-2xl bg-surface ring-1 ring-hairline p-4 text-sm"
      >
        <p className="font-medium">
          Thanks for rating {"★".repeat(done.rating)}
        </p>
        <p className="text-muted-foreground text-xs mt-1">
          Your feedback goes straight to the kitchen.
        </p>
      </div>
    );
  }

  const submit = async () => {
    if (!rating) {
      toast.error("Tap a star rating first.");
      return;
    }
    setBusy(true);
    try {
      await submitOrderRating({
        data: { orderNo, token, rating, comment: comment.trim() || undefined },
      });
      setDone({ rating });
      onRated?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save your rating.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      id="rate"
      className="rounded-2xl ring-1 ring-hairline bg-card p-4 space-y-3"
    >
      <p className="text-sm font-medium">How was your plate?</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n === 1 ? "" : "s"}`}
            onClick={() => setRating(n)}
            className={`text-3xl leading-none transition-colors ${
              n <= rating
                ? "text-amber-500"
                : "text-muted-foreground/40 hover:text-amber-400"
            }`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
        maxLength={1000}
        placeholder="Anything we should know? (optional)"
        className="w-full rounded-xl bg-background ring-1 ring-hairline px-3 py-2 text-sm"
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => void submit()}
        className="w-full rounded-full bg-foreground text-background py-2.5 text-sm font-medium disabled:opacity-60"
      >
        {busy ? "Sending…" : "Send rating"}
      </button>
    </div>
  );
}
