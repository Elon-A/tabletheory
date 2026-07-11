import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import {
  fetchLocations,
  removeLocation,
  saveLocation,
} from "@/lib/api/backend.functions";
import type { DeliveryLocationRecord } from "@/lib/types";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/locations")({
  component: AdminLocations,
});

function AdminLocations() {
  const [items, setItems] = useState<DeliveryLocationRecord[]>([]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const reload = async () => {
    setItems(await fetchLocations({ data: { activeOnly: false } }));
  };

  useEffect(() => {
    reload().catch((e) =>
      toast.error(e instanceof Error ? e.message : "Failed to load locations"),
    );
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      await saveLocation({ data: { name: name.trim() } });
      setName("");
      toast.success("Location added.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add location.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (loc: DeliveryLocationRecord) => {
    try {
      await saveLocation({
        data: { id: loc.id, name: loc.name, active: !loc.active },
      });
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const remove = async (id: number) => {
    try {
      await removeLocation({ data: { id } });
      toast.success("Location removed.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove.");
    }
  };

  return (
    <PortalShell role="admin" title="Delivery areas">
      <p className="text-sm text-muted-foreground mb-8 max-w-xl">
        These appear in the storefront delivery dropdown. Customers pick an area, then add plot /
        landmark details.
      </p>

      <form onSubmit={add} className="flex flex-col sm:flex-row gap-3 mb-8 max-w-xl">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Kololo, Nakasero, Bugolobi"
          maxLength={120}
          className="flex-1 rounded-xl border border-input bg-background px-4 py-3 text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="px-5 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
        >
          Add area
        </button>
      </form>

      <div className="space-y-3 max-w-xl">
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground rounded-2xl ring-1 ring-hairline p-6 text-center">
            No delivery areas yet — add Kololo, Ntinda, etc.
          </p>
        )}
        {items.map((loc) => (
          <div
            key={loc.id}
            className="flex items-center justify-between gap-3 rounded-2xl ring-1 ring-hairline bg-card px-4 py-3"
          >
            <div>
              <p className="font-medium text-sm">{loc.name}</p>
              <p className="text-[11px] text-muted-foreground uppercase tracking-widest mt-0.5">
                {loc.active ? "Active" : "Hidden"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggle(loc)}
                className="text-xs px-3 py-1.5 rounded-full ring-1 ring-hairline"
              >
                {loc.active ? "Hide" : "Show"}
              </button>
              <button
                type="button"
                onClick={() => remove(loc.id)}
                className="text-xs px-3 py-1.5 rounded-full text-destructive ring-1 ring-destructive/30"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </PortalShell>
  );
}
