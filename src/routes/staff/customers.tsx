import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal/portal-shell";
import { mockCustomers } from "@/lib/admin-data";

export const Route = createFileRoute("/staff/customers")({
  component: StaffCustomers,
});

function StaffCustomers() {
  return (
    <PortalShell role="staff" title="Customers">
      <p className="text-sm text-muted-foreground mb-8">
        Quick view for follow-up — full profiles live in admin.
      </p>
      <ul className="space-y-3">
        {mockCustomers.map((c) => (
          <li key={c.id} className="rounded-2xl ring-1 ring-hairline p-4 flex justify-between items-center">
            <div>
              <p className="font-medium">{c.name}</p>
              <p className="text-sm text-muted-foreground">{c.phone}</p>
            </div>
            <div className="text-right text-sm">
              <p>{c.ordersCount} orders</p>
              <p className="text-xs text-muted-foreground">{c.isNew ? "New" : "Returning"}</p>
            </div>
          </li>
        ))}
      </ul>
    </PortalShell>
  );
}
