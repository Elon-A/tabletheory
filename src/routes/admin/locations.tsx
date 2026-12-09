import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import {
  fetchLocations,
  fetchSettings,
  removeLocation,
  saveLocation,
} from "@/lib/api/backend.functions";
import type { AppSettings, DeliveryLocationRecord } from "@/lib/types";
import { formatMoney } from "@/lib/types";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/locations")({
  component: AdminLocations,
});

function AdminLocations() {
  const [items, setItems] = useState<DeliveryLocationRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [name, setName] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [busy, setBusy] = useState(false);
  const [editingFeeId, setEditingFeeId] = useState<number | null>(null);
  const [editingFeeValue, setEditingFeeValue] = useState("");

  const reload = async () => {
    const [locs, s] = await Promise.all([
      fetchLocations({ data: { activeOnly: false } }),
      fetchSettings(),
    ]);
    setItems(locs);
    setSettings(s);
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
      await saveLocation({
        data: {
          name: name.trim(),
          deliveryFee: Math.max(0, Number(deliveryFee) || 0),
        },
      });
      setName("");
      setDeliveryFee("0");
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
        data: {
          id: loc.id,
          name: loc.name,
          active: !loc.active,
          deliveryFee: loc.deliveryFee,
        },
      });
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  const startEditFee = (loc: DeliveryLocationRecord) => {
    setEditingFeeId(loc.id);
    setEditingFeeValue(String(loc.deliveryFee ?? 0));
  };

  const saveFee = async (loc: DeliveryLocationRecord) => {
    const fee = Math.max(0, Number(editingFeeValue) || 0);
    try {
      await saveLocation({
        data: {
          id: loc.id,
          name: loc.name,
          active: loc.active,
          deliveryFee: fee,
        },
      });
      setEditingFeeId(null);
      toast.success("Shipping fee updated.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update fee.");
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

  const currency = settings?.currencyCode ?? "UGX";

  return (
    <PortalShell role="admin" title="Delivery areas">
      <p className="text-sm text-muted-foreground mb-8 max-w-xl">
        These appear in the storefront delivery dropdown. Set a shipping fee per area; it is added
        at checkout.
      </p>

      <form onSubmit={add} className="flex flex-col sm:flex-row gap-3 mb-8 max-w-2xl">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Kololo, Nakasero, Bugolobi"
          maxLength={120}
          className="flex-1 rounded-xl border border-input bg-background px-4 py-3 text-sm"
        />
        <input
          type="number"
          min={0}
          step={settings?.currencyDecimals === 0 ? 100 : 0.01}
          value={deliveryFee}
          onChange={(e) => setDeliveryFee(e.target.value)}
          placeholder={`Fee (${currency})`}
          className="w-full sm:w-36 rounded-xl border border-input bg-background px-4 py-3 text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="px-5 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
        >
          Add area
        </button>
      </form>

      <div className="space-y-3 max-w-2xl">
        {items.length === 0 && (
          <p className="text-sm text-muted-foreground rounded-2xl ring-1 ring-hairline p-6 text-center">
            No delivery areas yet. Add Kololo, Ntinda, etc.
          </p>
        )}
        {items.map((loc) => (
          <div
            key={loc.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl ring-1 ring-hairline bg-card px-4 py-3"
          >
            <div className="min-w-0">
              <p className="font-medium text-sm">{loc.name}</p>
              <p className="text-[11px] text-muted-foreground uppercase tracking-widest mt-0.5">
                {loc.active ? "Active" : "Hidden"}
              </p>
              {editingFeeId === loc.id ? (
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    step={settings?.currencyDecimals === 0 ? 100 : 0.01}
                    value={editingFeeValue}
                    onChange={(e) => setEditingFeeValue(e.target.value)}
                    className="w-32 rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => saveFee(loc)}
                    className="text-xs px-3 py-1.5 rounded-full bg-primary text-primary-foreground"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingFeeId(null)}
                    className="text-xs px-3 py-1.5 rounded-full ring-1 ring-hairline"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground mt-1">
                  Shipping:{" "}
                  <span className="text-foreground font-medium">
                    {settings
                      ? formatMoney(loc.deliveryFee ?? 0, settings)
                      : `${loc.deliveryFee ?? 0} ${currency}`}
                  </span>
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {editingFeeId !== loc.id && (
                <button
                  type="button"
                  onClick={() => startEditFee(loc)}
                  className="text-xs px-3 py-1.5 rounded-full ring-1 ring-hairline"
                >
                  Set fee
                </button>
              )}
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
