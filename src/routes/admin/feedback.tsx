import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { fetchFeedbackList } from "@/lib/api/backend.functions";
import type { FeedbackRecord } from "@/lib/types";
import { Star } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/feedback")({
  component: AdminFeedback,
});

function AdminFeedback() {
  const [items, setItems] = useState<FeedbackRecord[]>([]);

  useEffect(() => {
    fetchFeedbackList()
      .then(setItems)
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load feedback"));
  }, []);

  const avg =
    items.length > 0 ? items.reduce((s, f) => s + f.rating, 0) / items.length : 0;

  return (
    <PortalShell role="admin" title="Customer feedback">
      <p className="text-sm text-muted-foreground mb-2">
        Average rating:{" "}
        <span className="font-medium text-foreground">
          {items.length ? `${avg.toFixed(1)} / 5` : "—"}
        </span>
      </p>

      <div className="space-y-4 mt-8">
        {items.map((f) => (
          <div key={f.id} className="rounded-2xl ring-1 ring-hairline bg-card p-5">
            <div className="flex items-center gap-1 mb-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={`size-4 ${i < f.rating ? "fill-foreground stroke-none" : "text-muted-foreground/30"}`}
                />
              ))}
            </div>
            <p className="text-sm leading-relaxed">{f.comment}</p>
            <p className="text-xs text-muted-foreground mt-3">
              {f.customerName} · {f.mealTitle.split(" with ")[0]}
            </p>
          </div>
        ))}
      </div>
    </PortalShell>
  );
}
