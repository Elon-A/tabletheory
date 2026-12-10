import { Link, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { LogOut, Package, UserRound } from "lucide-react";
import { toast } from "sonner";
import { BrandLockup } from "./brand-lockup";
import { ThemeToggle } from "./theme-toggle";
import { logoutCustomer } from "@/lib/api/backend.functions";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";

type CustomerShellProps = {
  name?: string | null;
  children: React.ReactNode;
  /** Highlight which section is active in the subnav */
  active?: "orders" | "account";
};

export function CustomerShell({ name, children, active }: CustomerShellProps) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const current: "orders" | "account" =
    active ?? (pathname.startsWith("/account/orders") ? "orders" : "account");
  const [busy, setBusy] = useState(false);
  const first = (name || "").trim().split(/\s+/)[0] || "You";

  const onLogout = async () => {
    setBusy(true);
    try {
      await logoutCustomer();
      window.location.assign("/");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not sign out.");
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-40 border-b border-hairline bg-background/90 backdrop-blur-md">
        <div className="max-w-lg mx-auto w-full px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <BrandLockup className="shrink-0" />
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden xs:inline text-xs text-muted-foreground max-w-[6rem] truncate">
              {first}
            </span>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => void onLogout()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-hairline hover:bg-accent disabled:opacity-60"
              aria-label="Sign out"
            >
              <LogOut className="size-3.5" />
              <span className="hidden sm:inline">{busy ? "…" : "Sign out"}</span>
            </button>
          </div>
        </div>
        <div className="max-w-lg mx-auto w-full px-4 sm:px-6 pb-3 flex gap-2">
          <SubLink
            to="/account/orders"
            active={current === "orders"}
            icon={<Package className="size-3.5" />}
            label="Orders"
          />
          <SubLink
            to="/account"
            active={current === "account"}
            icon={<UserRound className="size-3.5" />}
            label="Profile"
          />
          <Link
            to="/"
            className="ml-auto text-xs font-medium text-muted-foreground hover:text-foreground self-center"
          >
            Menu
          </Link>
        </div>
      </header>
      <div className="flex-1 max-w-lg mx-auto w-full px-4 sm:px-6 py-8 sm:py-10">{children}</div>
      <Toaster position="top-center" />
    </div>
  );
}

function SubLink({
  to,
  active,
  icon,
  label,
}: {
  to: "/account" | "/account/orders";
  active: boolean;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
        active
          ? "bg-primary text-primary-foreground"
          : "ring-1 ring-hairline text-muted-foreground hover:text-foreground",
      )}
    >
      {icon}
      {label}
    </Link>
  );
}
