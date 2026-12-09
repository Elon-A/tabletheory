import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";
import { fetchSettings } from "@/lib/api/backend.functions";
import { THEME_CHANGE_EVENT, readPrefersDark } from "@/components/table-theory/theme-toggle";
import {
  DEFAULT_LAYOUT,
  DEFAULT_PALETTE,
  normalizeStorefrontLayout,
  paletteFromSettings,
  themeToCssVars,
  type StorefrontLayoutId,
  type ThemePalette,
} from "@/lib/theme";

const CSS_VAR_KEYS = Object.keys(themeToCssVars(DEFAULT_PALETTE));

function isPortalPath(pathname: string) {
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/staff") ||
    pathname.startsWith("/rider") ||
    pathname.startsWith("/portal")
  );
}

function applyTheme(palette: ThemePalette, layout: StorefrontLayoutId) {
  const root = document.documentElement;
  const vars = themeToCssVars(palette);
  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }
  root.dataset.layout = layout;
}

function clearPaletteVars() {
  const root = document.documentElement;
  for (const k of CSS_VAR_KEYS) {
    root.style.removeProperty(k);
  }
}

function clearTheme() {
  clearPaletteVars();
  delete document.documentElement.dataset.layout;
}

/** Applies storefront palette CSS vars + data-layout on public pages only.
 *  CMS palette is light-mode only — dark mode uses `.dark` tokens in styles.css. */
export function BrandTheme({
  storefrontLayout,
  themeBackground,
  themeForeground,
  themePrimary,
  themeSurface,
  themeAccent,
}: {
  storefrontLayout?: string;
  themeBackground?: string;
  themeForeground?: string;
  themePrimary?: string;
  themeSurface?: string;
  themeAccent?: string;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hasProps = Boolean(
    storefrontLayout ||
      themeBackground ||
      themeForeground ||
      themePrimary ||
      themeSurface ||
      themeAccent,
  );
  const latestPalette = useRef<ThemePalette | null>(null);
  const latestLayout = useRef<StorefrontLayoutId>(DEFAULT_LAYOUT);

  useEffect(() => {
    if (typeof document === "undefined") return;

    const paint = () => {
      if (isPortalPath(pathname)) {
        clearTheme();
        return;
      }

      const layout = latestLayout.current;
      document.documentElement.dataset.layout = layout;

      // Inline brand vars beat `.dark` rules — clear them in dark mode so toggle works.
      const dark =
        readPrefersDark() || document.documentElement.classList.contains("dark");
      if (dark) {
        document.documentElement.classList.add("dark");
        clearPaletteVars();
        return;
      }

      if (latestPalette.current) {
        applyTheme(latestPalette.current, layout);
      }
    };

    if (hasProps) {
      latestPalette.current = paletteFromSettings({
        themeBackground,
        themeForeground,
        themePrimary,
        themeSurface,
        themeAccent,
      });
      latestLayout.current = normalizeStorefrontLayout(storefrontLayout);
      paint();
    }

    let cancelled = false;
    fetchSettings()
      .then((s) => {
        if (cancelled || isPortalPath(pathname)) return;
        latestPalette.current = paletteFromSettings(s);
        latestLayout.current = normalizeStorefrontLayout(s.storefrontLayout ?? DEFAULT_LAYOUT);
        paint();
      })
      .catch(() => {
        if (!cancelled && !isPortalPath(pathname) && !hasProps) {
          latestPalette.current = DEFAULT_PALETTE;
          latestLayout.current = DEFAULT_LAYOUT;
          paint();
        }
      });

    const onThemeChange = () => paint();
    window.addEventListener(THEME_CHANGE_EVENT, onThemeChange);

    return () => {
      cancelled = true;
      window.removeEventListener(THEME_CHANGE_EVENT, onThemeChange);
    };
  }, [
    pathname,
    hasProps,
    storefrontLayout,
    themeBackground,
    themeForeground,
    themePrimary,
    themeSurface,
    themeAccent,
  ]);

  return null;
}
