import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getCurrentUser } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex, nofollow" }],
  }),
  beforeLoad: async () => {
    const user = await getCurrentUser();
    if (!user || user.portalRole !== "admin") {
      throw redirect({ to: "/portal" });
    }
    return { user };
  },
  component: () => <Outlet />,
});
