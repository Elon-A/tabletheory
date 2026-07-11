/** Curated Google Fonts for storefront branding. */

export type SiteFont = {
  id: string;
  label: string;
  /** Primary CSS family name */
  family: string;
  /** Google Fonts CSS2 family param (without `family=` prefix) */
  google: string;
  vibe: string;
};

/** Headline / brand fonts (`font-display`) */
export const DISPLAY_FONTS: SiteFont[] = [
  {
    id: "instrument-sans",
    label: "Instrument Sans",
    family: "Instrument Sans",
    google: "Instrument+Sans:ital,wght@0,400..700;1,400..700",
    vibe: "Clean modern (default)",
  },
  {
    id: "fraunces",
    label: "Fraunces",
    family: "Fraunces",
    google: "Fraunces:opsz,wght@9..144,400..700",
    vibe: "Warm soft serif",
  },
  {
    id: "playfair-display",
    label: "Playfair Display",
    family: "Playfair Display",
    google: "Playfair+Display:ital,wght@0,400..700;1,400..700",
    vibe: "Editorial classic",
  },
  {
    id: "cormorant-garamond",
    label: "Cormorant Garamond",
    family: "Cormorant Garamond",
    google: "Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500",
    vibe: "Quiet luxury",
  },
  {
    id: "libre-baskerville",
    label: "Libre Baskerville",
    family: "Libre Baskerville",
    google: "Libre+Baskerville:ital,wght@0,400;0,700;1,400",
    vibe: "Bookish serif",
  },
  {
    id: "newsreader",
    label: "Newsreader",
    family: "Newsreader",
    google: "Newsreader:opsz,ital,wght@6..72,0,400..700;6..72,1,400..700",
    vibe: "Literary serif",
  },
  {
    id: "dm-serif-display",
    label: "DM Serif Display",
    family: "DM Serif Display",
    google: "DM+Serif+Display:ital@0;1",
    vibe: "Bold display serif",
  },
  {
    id: "young-serif",
    label: "Young Serif",
    family: "Young Serif",
    google: "Young+Serif",
    vibe: "Friendly serif",
  },
  {
    id: "bricolage",
    label: "Bricolage Grotesque",
    family: "Bricolage Grotesque",
    google: "Bricolage+Grotesque:opsz,wght@12..96,400..700",
    vibe: "Characterful sans",
  },
  {
    id: "syne",
    label: "Syne",
    family: "Syne",
    google: "Syne:wght@400..700",
    vibe: "Art-forward sans",
  },
  {
    id: "space-grotesk",
    label: "Space Grotesk",
    family: "Space Grotesk",
    google: "Space+Grotesk:wght@400..700",
    vibe: "Technical geometric",
  },
  {
    id: "outfit",
    label: "Outfit",
    family: "Outfit",
    google: "Outfit:wght@400..700",
    vibe: "Rounded contemporary",
  },
  {
    id: "sora",
    label: "Sora",
    family: "Sora",
    google: "Sora:wght@400..700",
    vibe: "Soft geometric",
  },
  {
    id: "manrope",
    label: "Manrope",
    family: "Manrope",
    google: "Manrope:wght@400..700",
    vibe: "Polished sans",
  },
  {
    id: "plus-jakarta",
    label: "Plus Jakarta Sans",
    family: "Plus Jakarta Sans",
    google: "Plus+Jakarta+Sans:ital,wght@0,400..700;1,400..700",
    vibe: "Friendly product",
  },
  {
    id: "archivo",
    label: "Archivo",
    family: "Archivo",
    google: "Archivo:ital,wght@0,400..700;1,400..700",
    vibe: "Strong grotesque",
  },
];

/** Body / UI fonts (`font-sans`) */
export const BODY_FONTS: SiteFont[] = [
  {
    id: "inter",
    label: "Inter",
    family: "Inter",
    google: "Inter:wght@400;500;600;700",
    vibe: "Neutral UI (default)",
  },
  {
    id: "instrument-sans",
    label: "Instrument Sans",
    family: "Instrument Sans",
    google: "Instrument+Sans:ital,wght@0,400..700;1,400..700",
    vibe: "Match headlines",
  },
  {
    id: "source-sans-3",
    label: "Source Sans 3",
    family: "Source Sans 3",
    google: "Source+Sans+3:ital,wght@0,400;0,500;0,600;0,700;1,400",
    vibe: "Readable workhorse",
  },
  {
    id: "dm-sans",
    label: "DM Sans",
    family: "DM Sans",
    google: "DM+Sans:ital,opsz,wght@0,9..40,400..700;1,9..40,400..700",
    vibe: "Geometric clarity",
  },
  {
    id: "ibm-plex-sans",
    label: "IBM Plex Sans",
    family: "IBM Plex Sans",
    google: "IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400",
    vibe: "Precise corporate",
  },
  {
    id: "work-sans",
    label: "Work Sans",
    family: "Work Sans",
    google: "Work+Sans:ital,wght@0,400..700;1,400..700",
    vibe: "Open & airy",
  },
  {
    id: "karla",
    label: "Karla",
    family: "Karla",
    google: "Karla:ital,wght@0,400..700;1,400..700",
    vibe: "Warm humanist",
  },
  {
    id: "figtree",
    label: "Figtree",
    family: "Figtree",
    google: "Figtree:ital,wght@0,400..700;1,400..700",
    vibe: "Friendly modern",
  },
  {
    id: "manrope",
    label: "Manrope",
    family: "Manrope",
    google: "Manrope:wght@400..700",
    vibe: "Soft professional",
  },
  {
    id: "outfit",
    label: "Outfit",
    family: "Outfit",
    google: "Outfit:wght@400..700",
    vibe: "Rounded body",
  },
];

export const DEFAULT_DISPLAY_FONT = "instrument-sans";
export const DEFAULT_BODY_FONT = "inter";

export function getDisplayFont(id: string | undefined | null): SiteFont {
  return DISPLAY_FONTS.find((f) => f.id === id) ?? DISPLAY_FONTS[0];
}

export function getBodyFont(id: string | undefined | null): SiteFont {
  return BODY_FONTS.find((f) => f.id === id) ?? BODY_FONTS[0];
}

export function fontCssStack(font: SiteFont): string {
  return `"${font.family}", ui-sans-serif, system-ui, sans-serif`;
}

/** Combined Google Fonts stylesheet URL for the selected pair. */
export function googleFontsStylesheetUrl(displayId?: string | null, bodyId?: string | null): string {
  const display = getDisplayFont(displayId);
  const body = getBodyFont(bodyId);
  const families = [...new Set([display.google, body.google])];
  return `https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join("&")}&display=swap`;
}

export function isValidDisplayFont(id: string): boolean {
  return DISPLAY_FONTS.some((f) => f.id === id);
}

export function isValidBodyFont(id: string): boolean {
  return BODY_FONTS.some((f) => f.id === id);
}
