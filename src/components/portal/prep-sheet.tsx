import { useCallback, useEffect, useState } from "react";
import { Printer } from "lucide-react";
import { toast } from "sonner";
import { fetchSettings } from "@/lib/api/backend.functions";
import { fetchPrepSheet } from "@/lib/api/features.functions";
import type { PrepSheet } from "@/lib/services/operations.server";
import type { AppSettings } from "@/lib/types";
import { formatMoney } from "@/lib/types";
import { StatCard } from "./portal-shell";

function localISODate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Kitchen prep counts + rider route sheets for one service day. Print-friendly. */
export function PrepSheetView() {
  const [date, setDate] = useState(localISODate());
  const [sheet, setSheet] = useState<PrepSheet | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, cfg] = await Promise.all([
        fetchPrepSheet({ data: { serviceDate: date } }),
        settings ? Promise.resolve(settings) : fetchSettings(),
      ]);
      setSheet(s);
      setSettings(cfg);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not load the prep sheet.",
      );
    } finally {
      setLoading(false);
    }
  }, [date, settings]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const money = (n: number) =>
    settings ? formatMoney(n, settings) : String(n);

  return (
    <div className="space-y-8 prep-sheet">
      <style>{`@media print {
        aside, nav, header, .no-print { display: none !important; }
        .prep-sheet { color: #000; }
        .prep-route { break-inside: avoid; page-break-inside: avoid; }
        .prep-route + .prep-route { break-before: page; }
      }`}</style>

      <div className="no-print flex flex-wrap items-end gap-3">
        <div>
          <label className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
            Service day
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 block rounded-xl border border-input bg-background px-3 py-2 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => setDate(localISODate())}
          className="px-3 py-2 rounded-full ring-1 ring-hairline text-xs font-medium"
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => setDate(localISODate(1))}
          className="px-3 py-2 rounded-full ring-1 ring-hairline text-xs font-medium"
        >
          Tomorrow
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="ml-auto inline-flex items-center gap-2 px-4 py-2 rounded-full bg-foreground text-background text-xs font-medium"
        >
          <Printer className="size-3.5" /> Print
        </button>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}

      {sheet && !loading && (
        <>
          <h2 className="hidden print:block text-xl font-semibold">
            Prep sheet · {sheet.serviceDate}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard label="Plates" value={sheet.totals.plates} />
            <StatCard label="Orders" value={sheet.totals.orders} />
            <StatCard
              label="Cash to collect"
              value={money(sheet.totals.codToCollect)}
            />
            <StatCard
              label="Prepay unpaid"
              value={sheet.totals.unpaidPrepay}
              hint="MoMo orders not marked paid"
            />
          </div>

          {sheet.totals.orders === 0 ? (
            <p className="text-sm text-muted-foreground">
              No orders for this day yet.
            </p>
          ) : (
            <>
              <div className="grid md:grid-cols-2 gap-6">
                <Table
                  title="Cook"
                  head={["Plate", "Plates", "Orders"]}
                  rows={sheet.byMeal.map((m) => [
                    m.mealTitle,
                    m.plates,
                    m.orders,
                  ])}
                />
                <Table
                  title="By delivery zone"
                  head={["Zone", "Plates", "Orders"]}
                  rows={sheet.byZone.map((z) => [z.zone, z.plates, z.orders])}
                />
              </div>

              <div className="space-y-6">
                <h3 className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                  Rider route sheets
                </h3>
                {sheet.routes.map((route) => (
                  <section
                    key={route.riderName}
                    className="prep-route rounded-2xl ring-1 ring-hairline bg-card p-4"
                  >
                    <div className="flex justify-between items-baseline mb-3">
                      <h4 className="font-medium">{route.riderName}</h4>
                      <p className="text-xs text-muted-foreground">
                        {route.stops.length} stop
                        {route.stops.length === 1 ? "" : "s"} · collect{" "}
                        {money(route.stops.reduce((n, s) => n + s.collect, 0))}
                      </p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-[10px] uppercase tracking-widest text-muted-foreground">
                            <th className="py-1 pr-3">#</th>
                            <th className="py-1 pr-3">Order</th>
                            <th className="py-1 pr-3">Customer</th>
                            <th className="py-1 pr-3">Zone / address</th>
                            <th className="py-1 pr-3">Plates</th>
                            <th className="py-1 pr-3">Collect</th>
                            <th className="py-1">✓</th>
                          </tr>
                        </thead>
                        <tbody>
                          {route.stops.map((s, i) => (
                            <tr
                              key={s.orderNo}
                              className="border-t border-hairline align-top"
                            >
                              <td className="py-2 pr-3">{i + 1}</td>
                              <td className="py-2 pr-3 font-mono text-xs">
                                {s.orderNo}
                              </td>
                              <td className="py-2 pr-3">
                                {s.customerName}
                                <br />
                                <a
                                  href={`tel:${s.phone}`}
                                  className="text-xs text-muted-foreground"
                                >
                                  {s.phone}
                                </a>
                              </td>
                              <td className="py-2 pr-3">
                                <span className="font-medium">{s.zone}</span>
                                <br />
                                <span className="text-xs text-muted-foreground">
                                  {s.address}
                                </span>
                                {s.notes && (
                                  <span className="block text-xs italic mt-0.5">
                                    {s.notes}
                                  </span>
                                )}
                              </td>
                              <td className="py-2 pr-3">{s.quantity}</td>
                              <td className="py-2 pr-3 whitespace-nowrap">
                                {s.collect > 0 ? (
                                  <span className="font-medium">
                                    {money(s.collect)}
                                  </span>
                                ) : (
                                  <span className="text-xs text-muted-foreground">
                                    {s.paid ? "Paid" : s.payment.toUpperCase()}
                                  </span>
                                )}
                              </td>
                              <td className="py-2">
                                <span className="inline-block size-4 rounded border border-foreground/40" />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

function Table({
  title,
  head,
  rows,
}: {
  title: string;
  head: string[];
  rows: Array<Array<string | number>>;
}) {
  return (
    <div className="rounded-2xl ring-1 ring-hairline bg-card p-4">
      <h3 className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground mb-2">
        {title}
      </h3>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[10px] uppercase tracking-widest text-muted-foreground">
            {head.map((h) => (
              <th key={h} className="py-1 pr-3">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={String(r[0])} className="border-t border-hairline">
              {r.map((c, i) => (
                <td
                  key={i}
                  className={`py-2 pr-3 ${i === 1 ? "font-medium text-base" : ""}`}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
