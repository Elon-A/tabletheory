import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export const THEME_CHANGE_EVENT = "tt-theme-change";

export function readPrefersDark() {
  if (typeof window === "undefined") return false;
  const stored = localStorage.getItem("tt-theme");
  if (stored === "dark") return true;
  if (stored === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyColorMode(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  localStorage.setItem("tt-theme", dark ? "dark" : "light");
  window.dispatchEvent(
    new CustomEvent(THEME_CHANGE_EVENT, { detail: { dark } }),
  );
}

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const prefersDark = readPrefersDark();
    setDark(prefersDark);
    document.documentElement.classList.toggle("dark", prefersDark);
    // Keep BrandTheme in sync after remounts (hash nav / soft reload)
    window.dispatchEvent(
      new CustomEvent(THEME_CHANGE_EVENT, { detail: { dark: prefersDark } }),
    );
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    applyColorMode(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="size-9 shrink-0 rounded-full ring-1 ring-hairline flex items-center justify-center bg-card shadow-sm hover:ring-foreground/15 transition-all"
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}
