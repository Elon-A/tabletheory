import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { fetchCatering, updateCatering } from "@/lib/api/backend.functions";
import type { CateringEnquiryRecord, CateringStatus } from "@/lib/types";
import { cateringStatusLabel } from "@/lib/types";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Bell, ChevronLeft, ChevronRight, MapPin, Search } from "lucide-react";

export const Route = createFileRoute("/admin/catering")({
  component: AdminCatering,
});

type StatusFilter =
  | "reminders"
  | "open"
  | "all"
  | "new"
  | "contacted"
  | "quoted"
  | "won"
  | "lost"
  | "closed";

const PAGE_SIZE = 25;

const tabs: { id: StatusFilter; label: string }[] = [
  { id: "reminders", label: "Reminders" },
  { id: "open", label: "Open" },
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "quoted", label: "Quoted" },
  { id: "won", label: "Won" },
  { id: "lost", label: "Lost" },
  { id: "all", label: "All" },
];

const pipelineStatuses: CateringStatus[] = [
  "new",
  "contacted",
  "quoted",
  "won",
  "lost",
  "closed",
];

function AdminCatering() {
  const [items, setItems] = useState<CateringEnquiryRecord[]>([]);
  const [filter, setFilter] = useState<StatusFilter>("open");
  const [q, setQ] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setQDebounced(q.trim()), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    setPage(1);
  }, [filter, qDebounced]);

  const reload = async () => {
    setLoading(true);
    try {
      const list = await fetchCatering({
        data: {
          status: filter,
          q: qDebounced || undefined,
          page,
          pageSize: PAGE_SIZE,
        },
      });
      setItems(list.enquiries);
      setTotal(list.total);
      setCounts(list.counts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    reload().catch((e) =>
      toast.error(e instanceof Error ? e.message : "Failed to load catering enquiries"),
    );
  }, [filter, qDebounced, page]);

  const selected = useMemo(
    () => items.find((i) => i.id === selectedId) ?? null,
    [items, selectedId],
  );

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <PortalShell role="admin" title="Catering">
      <div className="flex flex-col gap-4 mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Pipeline for outside catering — notes, reminders, and deal outcomes.
          </p>
          <p className="text-sm text-muted-foreground">
            {total.toLocaleString()} match{total === 1 ? "" : "es"}
            {loading ? " · loading…" : ""}
          </p>
        </div>

        <div className="flex flex-wrap gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const count = counts[tab.id];
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "ring-1 ring-hairline text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
                {typeof count === "number" && (
                  <span className={`tabular-nums ${active ? "opacity-80" : ""}`}>{count}</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, org, phone, location, notes…"
            className="w-full rounded-xl border border-input bg-background pl-10 pr-4 py-2.5 text-sm"
          />
        </div>
      </div>

      <div className="rounded-2xl ring-1 ring-hairline overflow-hidden bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-[10px] uppercase tracking-widest text-muted-foreground">
                <th className="px-4 py-3 font-medium">Enquiry</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell">Contact</th>
                <th className="px-4 py-3 font-medium">Event</th>
                <th className="px-4 py-3 font-medium hidden lg:table-cell">Location</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right hidden sm:table-cell">Guests</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const active = selectedId === item.id;
                const reminderState = reminderFlag(item);
                return (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`border-b border-hairline last:border-0 cursor-pointer transition-colors ${
                      active ? "bg-primary/5" : "hover:bg-surface/80"
                    }`}
                  >
                    <td className="px-4 py-3 align-top">
                      <p className="font-mono text-xs">{item.enquiryNo}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 md:hidden">
                        {item.contactName}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {item.status === "new" && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-800 dark:text-sky-300">
                            New
                          </span>
                        )}
                        {reminderState && (
                          <span
                            className={`inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded ${reminderState.className}`}
                          >
                            <Bell className="size-2.5" />
                            {reminderState.label}
                          </span>
                        )}
                        {item.staffNotes && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface ring-1 ring-hairline text-muted-foreground">
                            Notes
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top hidden md:table-cell">
                      <p className="font-medium leading-tight">{item.contactName}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {item.organisation || item.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <p>{item.eventDate}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5 sm:hidden">
                        {item.guests} guests
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top hidden lg:table-cell text-muted-foreground max-w-[12rem]">
                      <p className="truncate">{item.eventLocation || "—"}</p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <span className="inline-flex text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full ring-1 ring-hairline">
                        {cateringStatusLabel(item.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-top text-right tabular-nums hidden sm:table-cell">
                      {item.guests}
                    </td>
                  </tr>
                );
              })}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center text-sm text-muted-foreground">
                    No enquiries match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-hairline bg-surface/40">
          <p className="text-xs text-muted-foreground">
            Page {page} of {pageCount}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium ring-1 ring-hairline disabled:opacity-40"
            >
              <ChevronLeft className="size-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= pageCount}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium ring-1 ring-hairline disabled:opacity-40"
            >
              Next <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      <Sheet open={selectedId != null} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto p-0 gap-0">
          {selected && (
            <EnquiryDetail
              key={selected.id}
              enquiry={selected}
              onSaved={async () => {
                await reload();
              }}
            />
          )}
        </SheetContent>
      </Sheet>
    </PortalShell>
  );
}

function reminderFlag(item: CateringEnquiryRecord) {
  if (!item.reminderAt) return null;
  if (["won", "lost", "closed"].includes(item.status)) return null;
  const when = new Date(item.reminderAt).getTime();
  if (Number.isNaN(when)) return null;
  const now = Date.now();
  if (when <= now) {
    return {
      label: "Due",
      className: "bg-amber-500/10 text-amber-800 dark:text-amber-300",
    };
  }
  if (when <= now + 24 * 60 * 60 * 1000) {
    return {
      label: "Soon",
      className: "bg-sky-500/10 text-sky-800 dark:text-sky-300",
    };
  }
  return {
    label: "Set",
    className: "bg-surface ring-1 ring-hairline text-muted-foreground",
  };
}

function toDatetimeLocalValue(iso: string | null) {
  if (!iso) return "";
  const match = String(iso).match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/);
  if (match) return `${match[1]}T${match[2]}`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDatetimeLocalValue(local: string) {
  if (!local.trim()) return null;
  const normalized = local.includes("T") ? local.replace("T", " ") : local;
  return normalized.length === 16 ? `${normalized}:00` : normalized;
}

function EnquiryDetail({
  enquiry,
  onSaved,
}: {
  enquiry: CateringEnquiryRecord;
  onSaved: () => Promise<void>;
}) {
  const [staffNotes, setStaffNotes] = useState(enquiry.staffNotes ?? "");
  const [eventLocation, setEventLocation] = useState(enquiry.eventLocation ?? "");
  const [reminderLocal, setReminderLocal] = useState(toDatetimeLocalValue(enquiry.reminderAt));
  const [status, setStatus] = useState<CateringStatus>(enquiry.status);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setStaffNotes(enquiry.staffNotes ?? "");
    setEventLocation(enquiry.eventLocation ?? "");
    setReminderLocal(toDatetimeLocalValue(enquiry.reminderAt));
    setStatus(enquiry.status);
  }, [enquiry]);

  const save = async (patch?: {
    status?: CateringStatus;
    markContacted?: boolean;
    clearReminder?: boolean;
  }) => {
    setSaving(true);
    try {
      await updateCatering({
        data: {
          id: enquiry.id,
          status: patch?.status ?? status,
          staffNotes,
          eventLocation,
          reminderAt: patch?.clearReminder ? null : fromDatetimeLocalValue(reminderLocal),
          markContacted: patch?.markContacted,
        },
      });
      if (patch?.status) setStatus(patch.status);
      if (patch?.clearReminder) setReminderLocal("");
      toast.success("Enquiry saved.");
      await onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  const quickReminder = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    d.setHours(9, 0, 0, 0);
    setReminderLocal(toDatetimeLocalValue(d.toISOString()));
  };

  return (
    <div className="flex flex-col min-h-full">
      <SheetHeader className="p-6 pb-4 border-b border-hairline text-left space-y-1">
        <SheetTitle className="font-mono text-base">{enquiry.enquiryNo}</SheetTitle>
        <SheetDescription className="text-foreground font-medium text-base">
          {enquiry.contactName}
        </SheetDescription>
        {enquiry.organisation && (
          <p className="text-sm text-muted-foreground">{enquiry.organisation}</p>
        )}
      </SheetHeader>

      <div className="p-6 space-y-5 flex-1">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <Meta label="Phone" value={enquiry.phone} />
          <Meta label="Email" value={enquiry.email || "—"} />
          <Meta label="Event date" value={enquiry.eventDate} />
          <Meta label="Guests" value={String(enquiry.guests)} />
          <Meta
            label="Received"
            value={new Date(enquiry.createdAt).toLocaleString()}
          />
          <Meta
            label="Contacted"
            value={
              enquiry.contactedAt
                ? new Date(enquiry.contactedAt).toLocaleString()
                : "Not yet"
            }
          />
        </div>

        {enquiry.notes && (
          <div className="rounded-xl bg-surface ring-1 ring-hairline px-4 py-3">
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Customer note
            </p>
            <p className="text-sm mt-1 leading-relaxed">{enquiry.notes}</p>
          </div>
        )}

        <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
            <MapPin className="size-3" /> Event location
          </label>
          <input
            value={eventLocation}
            onChange={(e) => setEventLocation(e.target.value)}
            placeholder="Venue, area, or address detail"
            maxLength={255}
            className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"
          />
        </div>

        <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Staff notes
          </label>
          <textarea
            value={staffNotes}
            onChange={(e) => setStaffNotes(e.target.value)}
            placeholder="Quote amount, dietary needs, decision-maker, next step…"
            rows={5}
            maxLength={4000}
            className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm resize-y min-h-[7rem]"
          />
          <p className="text-[11px] text-muted-foreground">
            Internal only — use this for anything you must not lose.
          </p>
        </div>

        <div className="space-y-3 rounded-xl ring-1 ring-hairline bg-surface/50 p-4">
          <div className="flex items-center gap-2">
            <Bell className="size-4 text-muted-foreground" />
            <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Follow-up reminder
            </p>
          </div>
          <input
            type="datetime-local"
            value={reminderLocal}
            onChange={(e) => setReminderLocal(e.target.value)}
            className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => quickReminder(1)}
              className="px-3 py-1.5 rounded-full text-xs ring-1 ring-hairline"
            >
              Tomorrow 9am
            </button>
            <button
              type="button"
              onClick={() => quickReminder(3)}
              className="px-3 py-1.5 rounded-full text-xs ring-1 ring-hairline"
            >
              In 3 days
            </button>
            <button
              type="button"
              onClick={() => quickReminder(7)}
              className="px-3 py-1.5 rounded-full text-xs ring-1 ring-hairline"
            >
              In 1 week
            </button>
            {reminderLocal && (
              <button
                type="button"
                onClick={() => setReminderLocal("")}
                className="px-3 py-1.5 rounded-full text-xs text-muted-foreground ring-1 ring-hairline"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="space-y-3 border-t border-hairline pt-4">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Pipeline</p>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as CateringStatus)}
            className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm"
          >
            {pipelineStatuses.map((s) => (
              <option key={s} value={s}>
                {cateringStatusLabel(s)}
              </option>
            ))}
          </select>

          <div className="flex flex-wrap gap-2">
            {enquiry.status === "new" && (
              <button
                type="button"
                disabled={saving}
                onClick={() => save({ status: "contacted", markContacted: true })}
                className="px-3 py-2 rounded-full text-xs font-medium bg-primary text-primary-foreground disabled:opacity-50"
              >
                Mark contacted
              </button>
            )}
            {status !== "won" && (
              <button
                type="button"
                disabled={saving}
                onClick={() => save({ status: "won", clearReminder: true })}
                className="px-3 py-2 rounded-full text-xs font-medium ring-1 ring-emerald-500/40 text-emerald-700 dark:text-emerald-400 disabled:opacity-50"
              >
                Deal won
              </button>
            )}
            {status !== "lost" && (
              <button
                type="button"
                disabled={saving}
                onClick={() => save({ status: "lost", clearReminder: true })}
                className="px-3 py-2 rounded-full text-xs font-medium ring-1 ring-hairline text-muted-foreground disabled:opacity-50"
              >
                Deal lost
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={() => save()}
          className="w-full px-4 py-3 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50"
        >
          {saving ? "Saving…" : "Save notes & reminder"}
        </button>
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="mt-0.5 break-words text-foreground/90">{value}</p>
    </div>
  );
}
