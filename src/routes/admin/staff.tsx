import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { mockStaff, type StaffMember } from "@/lib/admin-data";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/staff")({
  component: AdminStaff,
});

function AdminStaff() {
  const [staff, setStaff] = useState(mockStaff);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const addStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const member: StaffMember = {
      id: `s${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      role: "customer_care",
      active: true,
      lastActive: new Date().toISOString(),
    };
    setStaff((s) => [...s, member]);
    setName("");
    setEmail("");
    toast.success("Staff account created (local preview).");
  };

  return (
    <PortalShell role="admin" title="Staff accounts">
      <p className="text-sm text-muted-foreground mb-8">
        Create customer-care logins for order follow-up and delivery tracking.
      </p>

      <form onSubmit={addStaff} className="grid sm:grid-cols-3 gap-3 mb-10 p-5 rounded-2xl ring-1 ring-hairline bg-card">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-full bg-primary text-primary-foreground text-sm font-medium py-2"
        >
          Add staff member
        </button>
      </form>

      <div className="rounded-2xl ring-1 ring-hairline overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface/80 text-left text-[10px] uppercase tracking-widest text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id} className="border-t border-hairline">
                <td className="px-4 py-4 font-medium">{s.name}</td>
                <td className="px-4 py-4 text-muted-foreground">{s.email}</td>
                <td className="px-4 py-4 capitalize">{s.role.replace(/_/g, " ")}</td>
                <td className="px-4 py-4">
                  <span className={s.active ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}>
                    {s.active ? "Active" : "Inactive"}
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
