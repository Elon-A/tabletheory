import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getCurrentUser } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/staff")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex, nofollow" }],
  }),
  beforeLoad: async () => {
    const user = await getCurrentUser();
    if (!user) {
      throw redirect({ to: "/portal" });
    }
    // Admins may also open the staff desk
    if (user.portalRole !== "staff" && user.portalRole !== "admin") {
      throw redirect({ to: "/portal" });
    }
    return { user };
  },
  component: () => <Outlet />,
});
