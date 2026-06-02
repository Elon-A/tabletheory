import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getPortalRole } from "@/lib/portal-auth";

export const Route = createFileRoute("/staff")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const role = getPortalRole();
    if (role !== "staff" && role !== "admin") {
      throw redirect({ to: "/portal" });
    }
  },
  component: () => <Outlet />,
});
