import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal/portal-shell";
import { PrepSheetView } from "@/components/portal/prep-sheet";

export const Route = createFileRoute("/admin/prep")({
  component: () => (
    <PortalShell role="admin" title="Prep & routes">
      <PrepSheetView />
    </PortalShell>
  ),
});
