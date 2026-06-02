import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getPortalRole } from "@/lib/portal-auth";

export const Route = createFileRoute("/admin")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    if (getPortalRole() !== "admin") {
      throw redirect({ to: "/portal" });
    }
  },
  component: () => <Outlet />,
});
