import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal/portal-shell";
import { mockFeedback } from "@/lib/admin-data";
import { Star } from "lucide-react";

export const Route = createFileRoute("/admin/feedback")({
  component: AdminFeedback,
});

function AdminFeedback() {
  const avg =
    mockFeedback.reduce((s, f) => s + f.rating, 0) / mockFeedback.length;

  return (
    <PortalShell role="admin" title="Customer feedback">
      <p className="text-sm text-muted-foreground mb-2">
        Average rating: <span className="font-medium text-foreground">{avg.toFixed(1)} / 5</span>
      </p>

      <div className="space-y-4 mt-8">
        {mockFeedback.map((f) => (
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
