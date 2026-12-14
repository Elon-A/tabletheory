import { useEffect, useRef, useState } from "react";
import { Bell, BellOff } from "lucide-react";
import { toast } from "sonner";
import { fetchOrders } from "@/lib/api/backend.functions";

const STORAGE_KEY = "tt-order-alerts";
const POLL_MS = 20_000;

/** Two-tone chime via Web Audio — no asset file needed. */
function playChime() {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new Ctx();
    const notes = [880, 1320, 880, 1320];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
    window.setTimeout(() => void ctx.close(), 1200);
  } catch {
    /* audio unavailable */
  }
}

/**
 * Polls for new orders while the desk is open. When the total grows it chimes,
 * shows a desktop notification (if allowed) and calls `onNew` so the list refreshes.
 */
export function NewOrderAlerts({ onNew }: { onNew?: () => void }) {
  const [enabled, setEnabled] = useState(false);
  const lastTotal = useRef<number | null>(null);
  const onNewRef = useRef(onNew);
  onNewRef.current = onNew;

  useEffect(() => {
    setEnabled(window.localStorage.getItem(STORAGE_KEY) === "on");
  }, []);

  useEffect(() => {
    let stopped = false;
    const check = async () => {
      if (document.visibilityState === "hidden" && !enabled) return;
      try {
        const res = await fetchOrders({
          data: { status: "all", page: 1, pageSize: 1 },
        });
        const totalNow = Number(res.counts.all ?? res.total ?? 0);
        const prev = lastTotal.current;
        lastTotal.current = totalNow;
        if (stopped || prev == null || totalNow <= prev) return;
        const fresh = totalNow - prev;
        const newest = res.orders[0];
        const label =
          fresh === 1 && newest
            ? `New order ${newest.orderNo} — ${newest.mealTitle}`
            : `${fresh} new orders`;
        onNewRef.current?.();
        toast.success(label, { duration: 10_000 });
        if (enabled) {
          playChime();
          if (
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            new Notification("Table Theory", {
              body: label,
              tag: "tt-new-order",
            });
          }
        }
      } catch {
        /* transient — try again next tick */
      }
    };
    void check();
    const timer = window.setInterval(() => void check(), POLL_MS);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [enabled]);

  const toggle = async () => {
    const next = !enabled;
    setEnabled(next);
    window.localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    if (next) {
      playChime(); // also unlocks audio after a user gesture
      if ("Notification" in window && Notification.permission === "default") {
        await Notification.requestPermission().catch(() => undefined);
      }
      toast.message("Sound alerts on. Keep this tab open during service.");
    }
  };

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      aria-pressed={enabled}
      title={enabled ? "New-order sound is on" : "Turn on new-order sound"}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ring-1 transition-colors ${
        enabled
          ? "bg-foreground text-background ring-foreground"
          : "ring-hairline text-muted-foreground hover:text-foreground"
      }`}
    >
      {enabled ? (
        <Bell className="size-3.5" />
      ) : (
        <BellOff className="size-3.5" />
      )}
      {enabled ? "Alerts on" : "Sound alerts"}
    </button>
  );
}
