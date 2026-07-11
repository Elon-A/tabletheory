import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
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
    <nav className="fixed top-0 inset-x-0 z-40 px-6 py-5 backdrop-blur-md bg-background/70 border-b border-hairline">
      <div className="max-w-screen-xl mx-auto flex justify-between items-center">
        <div className="flex items-center gap-8">
          <Link to="/" className="font-display font-semibold tracking-tight text-lg">
            Table Theory
          </Link>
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
            <a href="/#contact" className="hover:text-foreground transition-colors">
              Contact
            </a>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/account"
            className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors max-w-[7rem] truncate"
          >
            {accountLabel}
          </Link>
          <Link
            to="/portal"
            className="hidden sm:inline text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Team
          </Link>
          <ThemeToggle />
          <button
            onClick={onReserve}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-full text-sm font-medium hover:opacity-90 transition-opacity"
          >
            Reserve Plate
          </button>
        </div>
      </div>
    </nav>
  );
}
