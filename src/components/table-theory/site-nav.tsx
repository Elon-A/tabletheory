import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { UserRound } from "lucide-react";
import { BrandLockup } from "./brand-lockup";
import { ThemeToggle } from "./theme-toggle";
import { getCurrentCustomer } from "@/lib/api/backend.functions";

export function SiteNav({ onReserve }: { onReserve: () => void }) {
  const [accountLabel, setAccountLabel] = useState("Account");

  useEffect(() => {
    getCurrentCustomer()
      .then((c) => {
        if (c?.name) setAccountLabel(c.name.split(" ")[0] || "Account");
        else setAccountLabel("Account");
      })
      .catch(() => setAccountLabel("Account"));
  }, []);

  return (
    <nav className="fixed top-0 inset-x-0 z-40 px-3 sm:px-6 py-3 sm:py-5 backdrop-blur-md bg-background/70 border-b border-hairline">
      <div className="max-w-screen-xl mx-auto flex justify-between items-center gap-2 min-w-0">
        <div className="flex items-center gap-8 min-w-0">
          <BrandLockup className="shrink-0" />
          <div className="hidden md:flex gap-6 text-sm font-medium text-muted-foreground">
            <Link
              to="/catering"
              className="hover:text-foreground transition-colors"
              activeProps={{ className: "text-foreground" }}
            >
              Catering
            </Link>
            <Link
              to="/menu"
              className="hover:text-foreground transition-colors"
              activeProps={{ className: "text-foreground" }}
            >
              This week
            </Link>
            <Link
              to="/blog"
              className="hover:text-foreground transition-colors"
              activeProps={{ className: "text-foreground" }}
            >
              Journal
            </Link>
            <Link
              to="/"
              hash="contact"
              className="hover:text-foreground transition-colors"
            >
              Contact
            </Link>
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <Link
            to="/account"
            aria-label={accountLabel}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <UserRound className="size-4 sm:hidden" />
            <span className="hidden sm:inline max-w-[7rem] truncate">{accountLabel}</span>
          </Link>
          <Link
            to="/portal"
            className="hidden sm:inline text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Team
          </Link>
          <ThemeToggle />
          <button
            type="button"
            onClick={onReserve}
            className="px-2.5 sm:px-4 py-1.5 sm:py-2 bg-primary text-primary-foreground rounded-full text-xs sm:text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <span className="sm:hidden">Reserve</span>
            <span className="hidden sm:inline">Reserve Plate</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
