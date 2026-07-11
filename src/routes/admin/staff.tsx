import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import {
  addStaff,
  changePassword,
  fetchStaff,
  resetStaffPassword,
  setStaffStatus,
} from "@/lib/api/backend.functions";
import type { StaffRecord, StaffRole } from "@/lib/types";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/staff")({
  component: AdminStaff,
});

function AdminStaff() {
  const [staff, setStaff] = useState<StaffRecord[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("staff123");
  const [role, setRole] = useState<StaffRole>("staff");
  const [resetId, setResetId] = useState<number | null>(null);
  const [resetPw, setResetPw] = useState("");
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");

  const reload = () =>
    fetchStaff()
      .then(setStaff)
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load staff"));

  useEffect(() => {
    reload();
  }, []);

  const onAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addStaff({ data: { name, email, password, role } });
      setName("");
      setEmail("");
      setPassword("staff123");
      toast.success("Staff account created.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create staff.");
    }
  };

  const toggleActive = async (s: StaffRecord) => {
    try {
      await setStaffStatus({ data: { id: s.id, active: !s.active } });
      toast.success(s.active ? "Account deactivated." : "Account activated.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update status.");
    }
  };

  const onReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resetId == null) return;
    try {
      await resetStaffPassword({ data: { id: resetId, newPassword: resetPw } });
      toast.success("Password reset.");
      setResetId(null);
      setResetPw("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Reset failed.");
    }
  };

  const onChangeOwn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw !== confirmPw) {
      toast.error("New passwords do not match.");
      return;
    }
    try {
      await changePassword({
        data: { currentPassword: currentPw, newPassword: newPw },
      });
      toast.success("Your password was updated.");
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not change password.");
    }
  };

  return (
    <PortalShell role="admin" title="Staff accounts">
      <p className="text-sm text-muted-foreground mb-8">
        Create logins, deactivate accounts, reset passwords, or change your own password.
      </p>

      <form
        onSubmit={onAdd}
        className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-10 p-5 rounded-2xl ring-1 ring-hairline bg-card"
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
          required
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm"
        />
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          required
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm"
        />
        <input
          type="text"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Temp password"
          required
          minLength={6}
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as StaffRole)}
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm"
        >
          <option value="staff">Staff</option>
          <option value="rider">Rider</option>
          <option value="manager">Manager</option>
          <option value="kitchen">Kitchen</option>
          <option value="admin">Admin</option>
        </select>
        <button
          type="submit"
          className="rounded-full bg-primary text-primary-foreground text-sm font-medium py-2"
        >
          Add account
        </button>
      </form>

      <div className="rounded-2xl ring-1 ring-hairline overflow-hidden mb-10">
        <table className="w-full text-sm">
          <thead className="bg-surface/80 text-left text-[10px] uppercase tracking-widest text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id} className="border-t border-hairline">
                <td className="px-4 py-4 font-medium">{s.name}</td>
                <td className="px-4 py-4 text-muted-foreground">{s.email}</td>
                <td className="px-4 py-4 capitalize">{s.role}</td>
                <td className="px-4 py-4">
                  <span
                    className={
                      s.active
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-muted-foreground"
                    }
                  >
                    {s.active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-4 py-4 text-right space-x-2">
                  <button
                    type="button"
                    onClick={() => {
                      setResetId(s.id);
                      setResetPw("");
                    }}
                    className="text-xs font-medium underline-offset-2 hover:underline"
                  >
                    Reset password
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleActive(s)}
                    className="text-xs font-medium underline-offset-2 hover:underline"
                  >
                    {s.active ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {resetId != null && (
        <form
          onSubmit={onReset}
          className="mb-10 p-5 rounded-2xl ring-1 ring-hairline bg-card flex flex-wrap gap-3 items-end"
        >
          <div className="flex-1 min-w-[200px]">
            <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">
              Reset password for #{resetId}
            </p>
            <input
              type="text"
              value={resetPw}
              onChange={(e) => setResetPw(e.target.value)}
              placeholder="New password (min 6)"
              required
              minLength={6}
              className="w-full rounded-xl border border-input bg-background px-4 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium"
          >
            Save new password
          </button>
          <button
            type="button"
            onClick={() => setResetId(null)}
            className="px-5 py-2 rounded-full ring-1 ring-hairline text-sm"
          >
            Cancel
          </button>
        </form>
      )}

      <section className="max-w-md rounded-2xl ring-1 ring-hairline bg-card p-6">
        <h2 className="font-display text-lg font-medium mb-1">Change my password</h2>
        <p className="text-xs text-muted-foreground mb-5">
          For the account you are currently signed in with.
        </p>
        <form onSubmit={onChangeOwn} className="space-y-3">
          <input
            type="password"
            value={currentPw}
            onChange={(e) => setCurrentPw(e.target.value)}
            placeholder="Current password"
            required
            className="w-full rounded-xl border border-input bg-background px-4 py-2 text-sm"
          />
          <input
            type="password"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            placeholder="New password"
            required
            minLength={6}
            className="w-full rounded-xl border border-input bg-background px-4 py-2 text-sm"
          />
          <input
            type="password"
            value={confirmPw}
            onChange={(e) => setConfirmPw(e.target.value)}
            placeholder="Confirm new password"
            required
            minLength={6}
            className="w-full rounded-xl border border-input bg-background px-4 py-2 text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-medium"
          >
            Update password
          </button>
        </form>
      </section>
    </PortalShell>
  );
}
