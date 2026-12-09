import { useEffect } from "react";
import { useRouterState } from "@tanstack/react-router";
import { fetchSettings } from "@/lib/api/backend.functions";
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

function clearTheme() {
  const root = document.documentElement;
  for (const k of CSS_VAR_KEYS) {
    root.style.removeProperty(k);
  }
  delete root.dataset.layout;
}

/** Applies storefront palette CSS vars + data-layout on public pages only. */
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

  useEffect(() => {
    if (typeof document === "undefined") return;

    if (isPortalPath(pathname)) {
      clearTheme();
      return;
    }

    // Immediate paint from root loader, then refresh so CMS saves apply without hard reload
    if (hasProps) {
      applyTheme(
        paletteFromSettings({
          themeBackground,
          themeForeground,
          themePrimary,
          themeSurface,
          themeAccent,
        }),
        normalizeStorefrontLayout(storefrontLayout),
      );
    }

    let cancelled = false;
    fetchSettings()
      .then((s) => {
        if (cancelled || isPortalPath(pathname)) return;
        applyTheme(
          paletteFromSettings(s),
          normalizeStorefrontLayout(s.storefrontLayout ?? DEFAULT_LAYOUT),
        );
      })
      .catch(() => {
        if (!cancelled && !isPortalPath(pathname) && !hasProps) {
          applyTheme(DEFAULT_PALETTE, DEFAULT_LAYOUT);
        }
      });

    return () => {
      cancelled = true;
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
