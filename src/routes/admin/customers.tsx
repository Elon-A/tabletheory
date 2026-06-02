import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal/portal-shell";
import { mockCustomers } from "@/lib/admin-data";

export const Route = createFileRoute("/admin/customers")({
  component: AdminCustomers,
});

function AdminCustomers() {
  return (
    <PortalShell role="admin" title="Customers">
      <p className="text-sm text-muted-foreground mb-8">
        Identify new vs repeat diners and review order history before MySQL sync.
      </p>
      <div className="rounded-2xl ring-1 ring-hairline overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface/80 text-left text-[10px] uppercase tracking-widest text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium hidden md:table-cell">Phone</th>
              <th className="px-4 py-3 font-medium">Orders</th>
              <th className="px-4 py-3 font-medium">Spent</th>
              <th className="px-4 py-3 font-medium">Type</th>
            </tr>
          </thead>
          <tbody>
            {mockCustomers.map((c) => (
              <tr key={c.id} className="border-t border-hairline hover:bg-surface/40">
                <td className="px-4 py-4">
                  <p className="font-medium">{c.name}</p>
                  {c.email && <p className="text-xs text-muted-foreground">{c.email}</p>}
                </td>
                <td className="px-4 py-4 hidden md:table-cell text-muted-foreground">{c.phone}</td>
                <td className="px-4 py-4">{c.ordersCount}</td>
                <td className="px-4 py-4">${c.totalSpent}</td>
                <td className="px-4 py-4">
                  <span
                    className={`text-[10px] uppercase tracking-widest ${
                      c.isNew ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                    }`}
                  >
                    {c.isNew ? "New" : "Returning"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PortalShell>
  );
}
