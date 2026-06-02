import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { mockOrders, ordersAcceptingNew, type AdminOrder, type OrderStatus } from "@/lib/admin-data";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/admin/orders")({
  component: AdminOrders,
});

const statusOptions: OrderStatus[] = [
  "pending",
  "confirmed",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

function AdminOrders() {
  const [orders, setOrders] = useState(mockOrders);
  const [accepting, setAccepting] = useState(ordersAcceptingNew);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");

  const filtered =
    filter === "all" ? orders : orders.filter((o) => o.status === filter);

  const updateStatus = (id: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    toast.success("Order status updated (local preview).");
  };

  return (
    <PortalShell role="admin" title="Orders">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <Switch
            checked={accepting}
            onCheckedChange={(v) => {
              setAccepting(v);
              toast.message(v ? "New orders enabled" : "New orders paused");
            }}
          />
          <span className="text-sm">{accepting ? "Accepting new orders" : "Not accepting new orders"}</span>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as OrderStatus | "all")}
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm"
        >
          <option value="all">All statuses</option>
          {statusOptions.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-4">
        {filtered.map((o) => (
          <OrderCard key={o.id} order={o} onStatusChange={updateStatus} />
        ))}
      </div>
    </PortalShell>
  );
}

function OrderCard({
  order,
  onStatusChange,
}: {
  order: AdminOrder;
  onStatusChange: (id: string, status: OrderStatus) => void;
}) {
  return (
    <div className="rounded-2xl ring-1 ring-hairline bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-muted-foreground">{order.orderNo}</p>
          <p className="font-medium mt-1">{order.customerName}</p>
          {order.isNewCustomer && (
            <span className="inline-block mt-1 text-[10px] uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
              New customer
            </span>
          )}
        </div>
        <p className="font-display text-lg">${order.total}</p>
      </div>
      <div className="mt-4 grid sm:grid-cols-2 gap-2 text-sm text-muted-foreground">
        <p>{order.mealTitle}</p>
        <p>{order.serviceDate}</p>
        <p>{order.address}</p>
        <p>
          {order.payment.toUpperCase()} · {order.phone}
        </p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {statusOptions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onStatusChange(order.id, s)}
            className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition-colors ${
              order.status === s
                ? "bg-primary text-primary-foreground"
                : "ring-1 ring-hairline text-muted-foreground hover:text-foreground"
            }`}
          >
            {s.replace(/_/g, " ")}
          </button>
        ))}
      </div>
    </div>
  );
}
