import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { mockPromos, type PromoCode } from "@/lib/admin-data";
import { toast } from "sonner";
import { Plus } from "lucide-react";

export const Route = createFileRoute("/admin/promos")({
  component: AdminPromos,
});

function AdminPromos() {
  const [promos, setPromos] = useState(mockPromos);
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState("10");

  const addPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    const entry: PromoCode = {
      id: `p${Date.now()}`,
      code: code.toUpperCase(),
      discountPercent: Number(percent),
      uses: 0,
      maxUses: 100,
      active: true,
      expiresAt: "2026-12-31",
    };
    setPromos((p) => [entry, ...p]);
    setCode("");
    toast.success("Promo created (local preview).");
  };

  const toggle = (id: string) => {
    setPromos((p) => p.map((x) => (x.id === id ? { ...x, active: !x.active } : x)));
  };

  return (
    <PortalShell role="admin" title="Promotions">
      <form onSubmit={addPromo} className="flex flex-wrap gap-3 mb-10 p-5 rounded-2xl ring-1 ring-hairline bg-card">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="CODE"
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm uppercase flex-1 min-w-[120px]"
        />
        <input
          type="number"
          value={percent}
          onChange={(e) => setPercent(e.target.value)}
          className="rounded-xl border border-input bg-background px-4 py-2 text-sm w-24"
          min={1}
          max={100}
        />
        <span className="self-center text-sm text-muted-foreground">% off</span>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium"
        >
          <Plus className="size-4" />
          Add code
        </button>
      </form>

      <div className="grid sm:grid-cols-2 gap-4">
        {promos.map((p) => (
          <div key={p.id} className="rounded-2xl ring-1 ring-hairline p-5 flex justify-between items-start">
            <div>
              <p className="font-mono font-medium text-lg">{p.code}</p>
              <p className="text-sm text-muted-foreground mt-1">{p.discountPercent}% off</p>
              <p className="text-xs text-muted-foreground mt-2">
                {p.uses}/{p.maxUses} uses · expires {p.expiresAt}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggle(p.id)}
              className={`text-xs font-medium uppercase tracking-widest px-3 py-1 rounded-full ring-1 ${
                p.active ? "ring-emerald-500/40 text-emerald-700 dark:text-emerald-400" : "ring-hairline text-muted-foreground"
              }`}
            >
              {p.active ? "Active" : "Paused"}
            </button>
          </div>
        ))}
      </div>
    </PortalShell>
  );
}
