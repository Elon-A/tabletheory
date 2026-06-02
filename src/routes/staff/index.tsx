import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { mockOrders, type OrderStatus } from "@/lib/admin-data";
import { toast } from "sonner";
import { Phone } from "lucide-react";

export const Route = createFileRoute("/staff/")({
  component: StaffOrders,
});

const staffStatuses: OrderStatus[] = ["pending", "confirmed", "out_for_delivery", "delivered"];

function StaffOrders() {
  const [orders, setOrders] = useState(mockOrders);

  const updateStatus = (id: string, status: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    toast.success("Status updated.");
  };

  const pending = orders.filter((o) => o.status === "pending");

  return (
    <PortalShell role="staff" title="Order desk">
      <p className="text-sm text-muted-foreground mb-6">
        {pending.length} order{pending.length !== 1 ? "s" : ""} need attention. Confirm, track, and
        update delivery status.
      </p>

      <div className="space-y-4">
        {orders.map((o) => (
          <div key={o.id} className="rounded-2xl ring-1 ring-hairline bg-card p-5">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <p className="font-mono text-xs text-muted-foreground">{o.orderNo}</p>
                <p className="font-medium mt-1">{o.customerName}</p>
                <p className="text-sm text-muted-foreground mt-1">{o.serviceDate}</p>
              </div>
              <span className="text-xs uppercase tracking-widest capitalize text-muted-foreground self-start">
                {o.status.replace(/_/g, " ")}
              </span>
            </div>
            <p className="text-sm mt-3 line-clamp-2">{o.mealTitle}</p>
            <p className="text-sm text-muted-foreground mt-1">{o.address}</p>
            <a
              href={`tel:${o.phone.replace(/\s/g, "")}`}
              className="inline-flex items-center gap-2 mt-3 text-sm font-medium hover:underline"
            >
              <Phone className="size-4" />
              {o.phone}
            </a>
            <div className="mt-4 flex flex-wrap gap-2">
              {staffStatuses.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => updateStatus(o.id, s)}
                  className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${
                    o.status === s
                      ? "bg-primary text-primary-foreground"
                      : "ring-1 ring-hairline text-muted-foreground"
                  }`}
                >
                  {s.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </PortalShell>
  );
}
