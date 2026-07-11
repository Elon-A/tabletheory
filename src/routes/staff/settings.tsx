import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { changePassword, updateStaffProfile } from "@/lib/api/backend.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/staff/settings")({
  component: StaffSettings,
});

const staffRoute = getRouteApi("/staff");

function StaffSettings() {
  const { user } = staffRoute.useRouteContext();
  const [name, setName] = useState(user.name);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [busyProfile, setBusyProfile] = useState(false);
  const [busyPw, setBusyPw] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyProfile(true);
    try {
      const next = await updateStaffProfile({ data: { name } });
      setName(next.name);
      toast.success("Name updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update name.");
    } finally {
      setBusyProfile(false);
    }
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw !== confirmPw) {
      toast.error("New passwords do not match.");
      return;
    }
    setBusyPw(true);
    try {
      await changePassword({
        data: { currentPassword: currentPw, newPassword: newPw },
      });
      toast.success("Password updated.");
      setCurrentPw("");
      setNewPw("");
      setConfirmPw("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setBusyPw(false);
    }
  };

  return (
    <PortalShell role="staff" title="Settings">
      <div className="max-w-md space-y-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Your account</p>
          <h1 className="font-display text-2xl font-medium mt-1">Profile</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Update how your name appears in the kitchen desk, and change your password.
          </p>
        </div>

        <form
          onSubmit={saveProfile}
          className="rounded-2xl ring-1 ring-hairline bg-card p-6 space-y-4"
        >
          <div>
            <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
              Full name
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
              Email
            </label>
            <input
              value={user.email}
              disabled
              className="mt-1.5 w-full rounded-xl border border-input bg-muted/40 px-4 py-3 text-sm text-muted-foreground"
            />
            <p className="text-[11px] text-muted-foreground mt-1.5">
              Email is your login — ask an admin if it needs changing.
            </p>
          </div>
          <button
            type="submit"
            disabled={busyProfile}
            className="w-full py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
          >
            {busyProfile ? "Saving…" : "Save name"}
          </button>
        </form>

        <form
          onSubmit={savePassword}
          className="rounded-2xl ring-1 ring-hairline bg-card p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-medium">Change password</h2>
          <input
            type="password"
            value={currentPw}
            onChange={(e) => setCurrentPw(e.target.value)}
            placeholder="Current password"
            required
            autoComplete="current-password"
            className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
          />
          <input
            type="password"
            value={newPw}
            onChange={(e) => setNewPw(e.target.value)}
            placeholder="New password"
            required
            minLength={6}
            autoComplete="new-password"
            className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
          />
          <input
            type="password"
            value={confirmPw}
            onChange={(e) => setConfirmPw(e.target.value)}
            placeholder="Confirm new password"
            required
            minLength={6}
            autoComplete="new-password"
            className="w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
          />
          <button
            type="submit"
            disabled={busyPw}
            className="w-full py-2.5 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
          >
            {busyPw ? "Updating…" : "Update password"}
          </button>
        </form>
      </div>
    </PortalShell>
  );
}
