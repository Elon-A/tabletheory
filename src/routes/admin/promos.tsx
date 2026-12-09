import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { addPromo, fetchPromos, fetchSettings, togglePromo } from "@/lib/api/backend.functions";
import type { AppSettings, DiscountType, PromoRecord } from "@/lib/types";
import { formatMoney } from "@/lib/types";
import { toast } from "sonner";
import { Plus } from "lucide-react";

export const Route = createFileRoute("/admin/promos")({
  component: AdminPromos,
});

function AdminPromos() {
  const [promos, setPromos] = useState<PromoRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<DiscountType>("percent");
  const [discountValue, setDiscountValue] = useState("10");
  const [maxUses, setMaxUses] = useState("100");
  const [expiresAt, setExpiresAt] = useState("");
  const [busy, setBusy] = useState(false);

  const reload = async () => {
    const [list, s] = await Promise.all([fetchPromos(), fetchSettings()]);
    setPromos(list);
    setSettings(s);
  };

  useEffect(() => {
    reload().catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load promos"));
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await addPromo({
        data: {
          code,
          discountType,
          discountValue: Number(discountValue),
          maxUses: maxUses ? Number(maxUses) : null,
          expiresAt: expiresAt || null,
        },
      });
      setCode("");
      setDiscountValue(discountType === "percent" ? "10" : "5000");
      toast.success("Promo created.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create promo.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (id: number, active: boolean) => {
    try {
      await togglePromo({ data: { id, active: !active } });
      toast.success(active ? "Promo deactivated." : "Promo activated.");
      await reload();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed.");
    }
  };

  return (
    <PortalShell role="admin" title="Promotions">
      <p className="text-sm text-muted-foreground mb-6 max-w-[52ch]">
        Create percentage or flat-fee discounts. Flat amounts use your store currency
        {settings ? ` (${settings.currencyCode})` : ""}.
      </p>

      <form
        onSubmit={add}
        className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3 mb-10 p-5 rounded-2xl ring-1 ring-hairline bg-card"
      >
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="CODE"
          required
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm uppercase lg:col-span-1"
        />
        <select
          value={discountType}
          onChange={(e) => {
            const t = e.target.value as DiscountType;
            setDiscountType(t);
            setDiscountValue(t === "percent" ? "10" : "5000");
          }}
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm"
        >
          <option value="percent">Percentage</option>
          <option value="flat">Flat fee</option>
        </select>
        <input
          type="number"
          value={discountValue}
          onChange={(e) => setDiscountValue(e.target.value)}
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm"
          min={discountType === "percent" ? 1 : 1}
          max={discountType === "percent" ? 100 : undefined}
          step={discountType === "percent" ? 1 : 100}
          required
        />
        <input
          type="number"
          value={maxUses}
          onChange={(e) => setMaxUses(e.target.value)}
          placeholder="Max uses"
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm"
          min={1}
        />
        <input
          type="date"
          value={expiresAt}
          onChange={(e) => setExpiresAt(e.target.value)}
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
        >
          <Plus className="size-4" />
          Add
        </button>
      </form>

      <div className="grid sm:grid-cols-2 gap-4">
        {promos.map((p) => (
          <div
            key={p.id}
            className="rounded-2xl ring-1 ring-hairline p-5 flex justify-between items-start"
          >
            <div>
              <p className="font-mono font-medium text-lg">{p.code}</p>
              <p className="text-sm text-muted-foreground mt-1">
                {p.discountType === "percent"
                  ? `${p.discountValue}% off`
                  : settings
                    ? `${formatMoney(p.discountValue, settings)} off`
                    : `${p.discountValue} off`}
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                {p.uses}/{p.maxUses ?? "∞"} uses
                {p.expiresAt ? ` · expires ${p.expiresAt}` : ""}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span
                className={`text-[10px] font-medium uppercase tracking-widest px-2 py-0.5 rounded-full ring-1 ${
                  p.active
                    ? "ring-emerald-500/40 text-emerald-700 dark:text-emerald-400"
                    : "ring-hairline text-muted-foreground"
                }`}
              >
                {p.active ? "Active" : "Inactive"}
              </span>
              <button
                type="button"
                onClick={() => toggle(p.id, p.active)}
                className="text-xs font-medium px-3 py-1.5 rounded-full ring-1 ring-hairline hover:bg-accent"
              >
                {p.active ? "Deactivate" : "Activate"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </PortalShell>
  );
}
