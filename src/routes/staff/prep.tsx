import { createFileRoute } from "@tanstack/react-router";
import { PortalShell } from "@/components/portal/portal-shell";
import { PrepSheetView } from "@/components/portal/prep-sheet";

export const Route = createFileRoute("/staff/prep")({
  component: () => (
    <PortalShell role="staff" title="Prep & routes">
      <PrepSheetView />
    </PortalShell>
  ),
});
