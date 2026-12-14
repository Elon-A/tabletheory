import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { PortalShell, StatCard } from "@/components/portal/portal-shell";
import { fetchSettings } from "@/lib/api/backend.functions";
import {
  fetchPaymentIssues,
  markRefunded,
  recheckPayment,
} from "@/lib/api/features.functions";
import type { PaymentIssue } from "@/lib/services/operations.server";
import type { AppSettings } from "@/lib/types";
import { formatMoney } from "@/lib/types";

export const Route = createFileRoute("/admin/payments")({
  component: AdminPayments,
});

function AdminPayments() {
  const [issues, setIssues] = useState<PaymentIssue[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [list, s] = await Promise.all([
        fetchPaymentIssues(),
        fetchSettings(),
      ]);
      setIssues(list);
      setSettings(s);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not load payments.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const refundsDue = useMemo(
    () => issues.filter((i) => i.kind === "paid_cancelled" && !i.refundedAt),
    [issues],
  );
  const refunded = useMemo(
    () => issues.filter((i) => i.kind === "paid_cancelled" && i.refundedAt),
    [issues],
  );
  const unpaid = useMemo(
    () => issues.filter((i) => i.kind === "unpaid_online"),
    [issues],
  );
  const money = (n: number) =>
    settings ? formatMoney(n, settings) : String(n);

  const recheck = async (issue: PaymentIssue) => {
    setBusyId(issue.id);
    try {
      const r = await recheckPayment({ data: { orderId: issue.id } });
      if (r.status === "paid") toast.success(r.message);
      else toast.message(r.message);
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Re-check failed.");
    } finally {
      setBusyId(null);
    }
  };

  const refund = async (issue: PaymentIssue) => {
    const note = window.prompt(
      `Record refund for ${issue.orderNo} (${money(issue.total)}).\nHow was it refunded? e.g. "MoMo reversal 0772…, ref 12345"`,
    );
    if (!note || note.trim().length < 3) return;
    setBusyId(issue.id);
    try {
      await markRefunded({ data: { orderId: issue.id, note: note.trim() } });
      toast.success(`${issue.orderNo} marked refunded.`);
      await load();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not record refund.",
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PortalShell role="admin" title="Payments">
      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <StatCard
          label="Refunds due"
          value={refundsDue.length}
          hint={money(refundsDue.reduce((n, i) => n + i.total, 0))}
        />
        <StatCard
          label="Unpaid online (3 days)"
          value={unpaid.length}
          hint="May have paid — re-check"
        />
        <StatCard label="Refunded" value={refunded.length} />
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}

      <Section
        title="Paid but cancelled — refund the customer or reopen the order"
        empty="Nothing to refund."
        items={refundsDue}
        money={money}
        render={(i) => (
          <button
            type="button"
            disabled={busyId === i.id}
            onClick={() => void refund(i)}
            className="px-3 py-1.5 rounded-full bg-foreground text-background text-xs font-medium disabled:opacity-50"
          >
            Mark refunded
          </button>
        )}
      />

      <Section
        title="Online checkouts not yet paid"
        empty="No unpaid online checkouts."
        items={unpaid}
        money={money}
        render={(i) => (
          <button
            type="button"
            disabled={busyId === i.id || !i.reference}
            title={
              i.reference
                ? "Ask Pesapal for the latest status"
                : "Checkout never started"
            }
            onClick={() => void recheck(i)}
            className="px-3 py-1.5 rounded-full ring-1 ring-hairline text-xs font-medium disabled:opacity-50"
          >
            {busyId === i.id ? "Checking…" : "Re-check with Pesapal"}
          </button>
        )}
      />

      {refunded.length > 0 && (
        <Section
          title="Refunded"
          empty=""
          items={refunded}
          money={money}
          render={(i) => (
            <span className="text-xs text-muted-foreground max-w-[22ch] text-right">
              {i.refundNote}
            </span>
          )}
        />
      )}
    </PortalShell>
  );
}

function Section({
  title,
  empty,
  items,
  money,
  render,
}: {
  title: string;
  empty: string;
  items: PaymentIssue[];
  money: (n: number) => string;
  render: (i: PaymentIssue) => React.ReactNode;
}) {
  return (
    <section className="mb-10">
      <h2 className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground mb-3">
        {title}
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((i) => (
            <li
              key={i.id}
              className="rounded-2xl ring-1 ring-hairline bg-card p-4 flex flex-wrap items-center gap-3 justify-between"
            >
              <div className="min-w-0">
                <p className="font-mono text-sm font-medium">
                  {i.orderNo}{" "}
                  <span className="ml-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                    {i.payment} · {i.status.replace(/_/g, " ")}
                  </span>
                </p>
                <p className="text-sm mt-0.5">
                  {i.customerName} ·{" "}
                  <a
                    href={`tel:${i.phone}`}
                    className="underline underline-offset-2"
                  >
                    {i.phone}
                  </a>
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {money(i.total)} · placed{" "}
                  {new Date(i.placedAt).toLocaleString()}
                  {i.paymentReceivedAt
                    ? ` · paid ${new Date(i.paymentReceivedAt).toLocaleString()}`
                    : ""}
                </p>
              </div>
              {render(i)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
