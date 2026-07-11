import { useEffect } from "react";
import { fetchSettings } from "@/lib/api/backend.functions";
import {
  DEFAULT_BODY_FONT,
  DEFAULT_DISPLAY_FONT,
  fontCssStack,
  getBodyFont,
  getDisplayFont,
  googleFontsStylesheetUrl,
} from "@/lib/fonts";

const LINK_ID = "tt-brand-fonts";

function applyFonts(displayId: string, bodyId: string) {
  const display = getDisplayFont(displayId);
  const body = getBodyFont(bodyId);
  const root = document.documentElement;
  root.style.setProperty("--font-display", fontCssStack(display));
  root.style.setProperty("--font-sans", fontCssStack(body));

  const href = googleFontsStylesheetUrl(displayId, bodyId);
  let link = document.getElementById(LINK_ID) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement("link");
    link.id = LINK_ID;
    link.rel = "stylesheet";
    document.head.appendChild(link);
  }
  if (link.href !== href) link.href = href;
}

/** Loads admin-selected Google Fonts and applies CSS variables site-wide. */
export function BrandFonts({
  displayFont,
  bodyFont,
}: {
  displayFont?: string;
  bodyFont?: string;
}) {
  useEffect(() => {
    if (displayFont || bodyFont) {
      applyFonts(displayFont || DEFAULT_DISPLAY_FONT, bodyFont || DEFAULT_BODY_FONT);
      return;
    }
    let cancelled = false;
    fetchSettings()
      .then((s) => {
        if (cancelled) return;
        applyFonts(s.displayFont || DEFAULT_DISPLAY_FONT, s.bodyFont || DEFAULT_BODY_FONT);
      })
      .catch(() => {
        if (!cancelled) applyFonts(DEFAULT_DISPLAY_FONT, DEFAULT_BODY_FONT);
      });
    return () => {
      cancelled = true;
    };
  }, [displayFont, bodyFont]);

  return null;
}
