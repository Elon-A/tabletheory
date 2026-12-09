export type StorefrontLayoutId = "orbit" | "ledger" | "stage";

export type ThemePalette = {
  background: string;
  foreground: string;
  primary: string;
  surface: string;
  accent: string;
};

export type LayoutMeta = {
  id: StorefrontLayoutId;
  name: string;
  blurb: string;
  /** Suggested starter palette shown on the layout card */
  paletteId: string;
};

const HEX_RE = /^#([0-9a-fA-F]{6})$/;

export const DEFAULT_LAYOUT: StorefrontLayoutId = "orbit";

/** Soft stone / charcoal — current storefront spirit */
export const DEFAULT_PALETTE: ThemePalette = {
  background: "#F9F7F2",
  foreground: "#2A2722",
  primary: "#2A2722",
  surface: "#F1EEE7",
  accent: "#E8E4DB",
};

export const THEME_PRESETS: { id: string; name: string; palette: ThemePalette }[] = [
  {
    id: "stone",
    name: "Stone",
    palette: DEFAULT_PALETTE,
  },
  {
    id: "ink",
    name: "Ink",
    palette: {
      background: "#F4F1EC",
      foreground: "#1A1C1E",
      primary: "#1A1C1E",
      surface: "#E9E5DE",
      accent: "#D9D3C8",
    },
  },
  {
    id: "grove",
    name: "Grove",
    palette: {
      background: "#F5F3EE",
      foreground: "#1F2A24",
      primary: "#2F4A3C",
      surface: "#E8EDE8",
      accent: "#D5E0D6",
    },
  },
];

export const STOREFRONT_LAYOUTS: LayoutMeta[] = [
  {
    id: "orbit",
    name: "Orbit",
    blurb: "Centered plate carousel. Meal title leads; brand stays quiet in the nav.",
    paletteId: "stone",
  },
  {
    id: "ledger",
    name: "Ledger",
    blurb: "Split editorial: plate beside type, price, and reserve. Days strip below.",
    paletteId: "ink",
  },
  {
    id: "stage",
    name: "Stage",
    blurb: "Full-bleed plate as the hero plane. Brand and CTA sit in a lower band.",
    paletteId: "grove",
  },
];

export function isStorefrontLayoutId(v: string): v is StorefrontLayoutId {
  return v === "orbit" || v === "ledger" || v === "stage";
}

export function normalizeStorefrontLayout(raw: string | undefined | null): StorefrontLayoutId {
  const v = (raw ?? "").trim().toLowerCase();
  return isStorefrontLayoutId(v) ? v : DEFAULT_LAYOUT;
}

export function isHexColor(v: string): boolean {
  return HEX_RE.test(v.trim());
}

export function normalizeHex(raw: string, fallback: string): string {
  const v = raw.trim();
  if (HEX_RE.test(v)) return `#${v.slice(1).toUpperCase()}`;
  if (/^[0-9a-fA-F]{6}$/.test(v)) return `#${v.toUpperCase()}`;
  return fallback;
}

export function normalizePalette(input: Partial<ThemePalette> | null | undefined): ThemePalette {
  return {
    background: normalizeHex(input?.background ?? "", DEFAULT_PALETTE.background),
    foreground: normalizeHex(input?.foreground ?? "", DEFAULT_PALETTE.foreground),
    primary: normalizeHex(input?.primary ?? "", DEFAULT_PALETTE.primary),
    surface: normalizeHex(input?.surface ?? "", DEFAULT_PALETTE.surface),
    accent: normalizeHex(input?.accent ?? "", DEFAULT_PALETTE.accent),
  };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const h = hex.replace("#", "");
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function luminance({ r, g, b }: { r: number; g: number; b: number }) {
  const toLin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

/** Pick black or white foreground for contrast on a fill. */
export function contrastForeground(hex: string): string {
  return luminance(hexToRgb(hex)) > 0.45 ? "#1A1814" : "#F9F7F2";
}

function mixHex(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const m = (x: number, y: number) => Math.round(x + (y - x) * t);
  const r = m(A.r, B.r);
  const g = m(A.g, B.g);
  const bl = m(A.b, B.b);
  const to = (n: number) => n.toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(bl)}`.toUpperCase();
}

function withAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgb(${r} ${g} ${b} / ${alpha})`;
}

/** Map admin palette → CSS custom properties used by the storefront. */
export function themeToCssVars(palette: ThemePalette): Record<string, string> {
  const p = normalizePalette(palette);
  const primaryFg = contrastForeground(p.primary);
  const mutedFg = mixHex(p.foreground, p.background, 0.42);
  const muted = mixHex(p.background, p.foreground, 0.06);
  const card = mixHex(p.background, "#FFFFFF", 0.55);

  return {
    "--background": p.background,
    "--foreground": p.foreground,
    "--surface": p.surface,
    "--primary": p.primary,
    "--primary-foreground": primaryFg,
    "--accent": p.accent,
    "--accent-foreground": p.foreground,
    "--secondary": p.surface,
    "--secondary-foreground": p.foreground,
    "--muted": muted,
    "--muted-foreground": mutedFg,
    "--card": card,
    "--card-foreground": p.foreground,
    "--popover": card,
    "--popover-foreground": p.foreground,
    "--border": withAlpha(p.foreground, 0.1),
    "--input": withAlpha(p.foreground, 0.12),
    "--ring": p.primary,
    "--hairline": withAlpha(p.foreground, 0.09),
    "--destructive": "#B33A2B",
    "--destructive-foreground": "#F9F7F2",
  };
}

export function paletteFromSettings(s: {
  themeBackground?: string;
  themeForeground?: string;
  themePrimary?: string;
  themeSurface?: string;
  themeAccent?: string;
}): ThemePalette {
  return normalizePalette({
    background: s.themeBackground,
    foreground: s.themeForeground,
    primary: s.themePrimary,
    surface: s.themeSurface,
    accent: s.themeAccent,
  });
}

export function getLayoutMeta(id: StorefrontLayoutId): LayoutMeta {
  return STOREFRONT_LAYOUTS.find((l) => l.id === id) ?? STOREFRONT_LAYOUTS[0]!;
}

export function getPresetById(id: string) {
  return THEME_PRESETS.find((p) => p.id === id) ?? THEME_PRESETS[0]!;
}
