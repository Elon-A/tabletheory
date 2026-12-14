import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { fetchMyOrders, getCurrentCustomer } from "@/lib/api/backend.functions";
import type { DeliveryOrderRecord } from "@/lib/types";
import { formatMoney, statusLabel } from "@/lib/types";
import { BrandLockup } from "@/components/table-theory/brand-lockup";
import { ThemeToggle } from "@/components/table-theory/theme-toggle";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";

export const Route = createFileRoute("/account/orders")({
  beforeLoad: async () => {
    const customer = await getCurrentCustomer();
    if (!customer) throw redirect({ to: "/account" });
    return { customer };
  },
  component: MyOrdersPage,
});

function MyOrdersPage() {
  const [orders, setOrders] = useState<DeliveryOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMyOrders()
      .then(setOrders)
      .catch((e) => toast.error(e instanceof Error ? e.message : "Could not load orders."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-6 py-5 border-b border-hairline flex items-center justify-between">
        <BrandLockup />
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link to="/account" className="text-xs font-medium text-muted-foreground hover:text-foreground">
            Account
          </Link>
        </div>
      </header>

      <div className="flex-1 max-w-lg mx-auto w-full px-6 py-12 space-y-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">History</p>
          <h1 className="font-display text-3xl font-medium mt-1">Your orders</h1>
        </div>

        {orders.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            <a
              href="/?reorder=1"
              className="rounded-full bg-foreground text-background text-center py-2.5 text-sm font-medium"
            >
              Order again
            </a>
            <Link
              to="/account/plans"
              className="rounded-full ring-1 ring-hairline text-center py-2.5 text-sm font-medium"
            >
              Weekly plan
            </Link>
          </div>
        )}

        {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {!loading && orders.length === 0 && (
          <p className="text-sm text-muted-foreground">No orders yet. Reserve a plate from the menu.</p>
        )}

        <div className="space-y-3">
          {orders.map((o) => (
            <Link
              key={o.id}
              to="/account/orders/$orderNo"
              params={{ orderNo: o.orderNo }}
              className="block rounded-2xl ring-1 ring-hairline bg-card p-4 hover:ring-foreground/20 transition-shadow"
            >
              <div className="flex justify-between gap-3">
                <p className="font-mono text-sm font-medium">{o.orderNo}</p>
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  {statusLabel(o.status)}
                </span>
              </div>
              <p className="text-sm mt-1">
                {o.mealTitle} · {o.quantity} plate{o.quantity === 1 ? "" : "s"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {formatMoney(o.total, {
                  currencyCode: o.currencyCode,
                  currencySymbol: "USh",
                  currencyDecimals: 0,
                })}{" "}
                · {new Date(o.placedAt).toLocaleString()}
              </p>
              {(o.status === "out_for_delivery" || o.status === "confirmed") && (
                <p className="text-xs text-foreground mt-2 underline underline-offset-2">Track delivery →</p>
              )}
            </Link>
          ))}
        </div>
      </div>
      <Toaster position="top-center" />
    </div>
  );
}
