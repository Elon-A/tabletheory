import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { fetchCustomers } from "@/lib/api/backend.functions";
import type { CustomerRecord } from "@/lib/types";
import { toast } from "sonner";

export const Route = createFileRoute("/staff/customers")({
  component: StaffCustomers,
});

function StaffCustomers() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [filter, setFilter] = useState<"all" | "first_time" | "repeat">("all");

  useEffect(() => {
    fetchCustomers({ data: { type: filter } })
      .then(setCustomers)
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load"));
  }, [filter]);

  return (
    <PortalShell role="staff" title="Customers">
      <div className="flex gap-1 p-1 rounded-xl ring-1 ring-hairline bg-surface w-fit mb-6">
        {(
          [
            ["all", "All"],
            ["first_time", "First-time"],
            ["repeat", "Repeat"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium ${
              filter === value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className="space-y-3">
        {customers.map((c) => (
          <li
            key={c.id}
            className="rounded-2xl ring-1 ring-hairline p-4 flex justify-between items-center"
          >
            <div>
              <p className="font-medium">{c.name ?? "Guest"}</p>
              <p className="text-sm text-muted-foreground">{c.phone}</p>
            </div>
            <div className="text-right text-sm">
              <p>{c.ordersCount} orders</p>
              <p
                className={`text-[10px] uppercase tracking-widest mt-1 ${
                  c.customerType === "first_time"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-muted-foreground"
                }`}
              >
                {c.customerType === "first_time" ? "First-time" : "Repeat"}
              </p>
            </div>
          </li>
        ))}
        {customers.length === 0 && (
          <li className="text-sm text-muted-foreground py-8 text-center">
            No customers in this filter.
          </li>
        )}
      </ul>
    </PortalShell>
  );
}
