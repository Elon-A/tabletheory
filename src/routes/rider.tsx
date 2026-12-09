import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getCurrentUser } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/rider")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex, nofollow" }],
  }),
  beforeLoad: async () => {
    const user = await getCurrentUser();
    if (!user) throw redirect({ to: "/portal" });
    if (user.portalRole !== "rider") {
      throw redirect({ to: user.portalRole === "admin" ? "/admin" : "/staff" });
    }
    return { user };
  },
  component: () => <Outlet />,
});
