import { Link, useRouterState } from "@tanstack/react-router";
import {
  BarChart3,
  Bike,
  CalendarClock,
  ClipboardList,
  Wallet,
  FileText,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Percent,
  Salad,
  Settings,
  Users,
  UserCog,
  UtensilsCrossed,
} from "lucide-react";
import type { PortalRole } from "@/lib/portal-auth";
import { logoutStaff } from "@/lib/api/backend.functions";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";

type NavItem = { to: string; label: string; icon: React.ReactNode };

const adminNav: NavItem[] = [
  { to: "/admin", label: "Dashboard", icon: <LayoutDashboard className="size-4" /> },
  { to: "/admin/meals", label: "Daily meals", icon: <Salad className="size-4" /> },
  { to: "/admin/orders", label: "Orders", icon: <Package className="size-4" /> },
  { to: "/admin/prep", label: "Prep & routes", icon: <ClipboardList className="size-4" /> },
  { to: "/admin/payments", label: "Payments", icon: <Wallet className="size-4" /> },
  { to: "/admin/plans", label: "Weekly plans", icon: <CalendarClock className="size-4" /> },
  { to: "/admin/catering", label: "Catering", icon: <UtensilsCrossed className="size-4" /> },
  { to: "/admin/locations", label: "Areas", icon: <MapPin className="size-4" /> },
  { to: "/admin/customers", label: "Customers", icon: <Users className="size-4" /> },
  { to: "/admin/analytics", label: "Analytics", icon: <BarChart3 className="size-4" /> },
  { to: "/admin/promos", label: "Promotions", icon: <Percent className="size-4" /> },
  { to: "/admin/feedback", label: "Feedback", icon: <MessageSquare className="size-4" /> },
  { to: "/admin/cms", label: "CMS", icon: <FileText className="size-4" /> },
  { to: "/admin/staff", label: "Staff", icon: <UserCog className="size-4" /> },
  { to: "/admin/settings", label: "Settings", icon: <Settings className="size-4" /> },
];

const staffNav: NavItem[] = [
  { to: "/staff", label: "Orders", icon: <Package className="size-4" /> },
  { to: "/staff/prep", label: "Prep & routes", icon: <ClipboardList className="size-4" /> },
  { to: "/staff/customers", label: "Customers", icon: <Users className="size-4" /> },
  { to: "/staff/settings", label: "Settings", icon: <Settings className="size-4" /> },
];

const riderNav: NavItem[] = [
  { to: "/rider", label: "Deliveries", icon: <Bike className="size-4" /> },
];

export function PortalShell({
  role,
  title,
  children,
}: {
  role: PortalRole;
  title: string;
  children: React.ReactNode;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const nav = role === "admin" ? adminNav : role === "rider" ? riderNav : staffNav;
  const home = role === "admin" ? "/admin" : role === "rider" ? "/rider" : "/staff";

  const logout = async () => {
    try {
      await logoutStaff();
    } catch {
      toast.error("Could not sign out cleanly.");
    }
    window.location.href = "/portal";
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <aside className="hidden md:flex w-56 shrink-0 flex-col border-r border-hairline bg-surface/50">
        <div className="p-6 border-b border-hairline">
          <Link to="/" className="font-display font-semibold tracking-tight text-lg block">
            Table Theory
          </Link>
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">
            {role === "admin" ? "Admin desk" : role === "rider" ? "Rider" : "Staff"} portal
          </p>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          {nav.map((item) => {
            const active =
              item.to === home
                ? pathname === item.to || pathname === `${item.to}/`
                : pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent",
                )}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-hairline">
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <LogOut className="size-4" />
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 border-b border-hairline bg-background/90 backdrop-blur-md px-4 py-4 md:px-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-medium tracking-tight">{title}</h1>
            <p className="text-xs text-muted-foreground mt-0.5 md:hidden capitalize">{role} portal</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="text-xs font-medium text-muted-foreground hover:text-foreground hidden sm:inline"
            >
              View site
            </Link>
            <button
              type="button"
              onClick={logout}
              className="md:hidden text-xs font-medium px-3 py-1.5 rounded-full ring-1 ring-hairline"
            >
              Sign out
            </button>
          </div>
        </header>

        <div className="md:hidden border-b border-hairline overflow-x-auto no-scrollbar">
          <div className="flex gap-1 p-2 min-w-max">
            {nav.map((item) => {
              const active = pathname === item.to || pathname.startsWith(`${item.to}/`);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap",
                    active ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        <main className="flex-1 p-4 md:p-8">{children}</main>
      </div>
      <Toaster position="top-center" richColors closeButton />
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl bg-card ring-1 ring-hairline p-5">
      <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="font-display text-2xl font-medium mt-2 tracking-tight">{value}</p>
      {hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}
    </div>
  );
}
