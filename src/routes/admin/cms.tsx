import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { BrandLockup } from "@/components/table-theory/brand-lockup";
import {
  fetchAdminSettings,
  fetchCmsContent,
  saveCmsContent,
  saveSettings,
} from "@/lib/api/backend.functions";
import { CMS_GROUPS } from "@/lib/cms";
import { CMS_HTML_HINT, sanitizeCmsHtml } from "@/lib/sanitize-html";
import {
  DEFAULT_LAYOUT,
  DEFAULT_PALETTE,
  STOREFRONT_LAYOUTS,
  THEME_PRESETS,
  getPresetById,
  isHexColor,
  normalizeHex,
  normalizeStorefrontLayout,
  type StorefrontLayoutId,
  type ThemePalette,
} from "@/lib/theme";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { ExternalLink } from "lucide-react";

export const Route = createFileRoute("/admin/cms")({
  component: AdminCms,
});

type CmsFieldRow = {
  key: string;
  group: string;
  label: string;
  multiline: boolean;
  html: boolean;
  seo: boolean;
  hint: string;
  value: string;
};

function AdminCms() {
  const [fields, setFields] = useState<CmsFieldRow[]>([]);
  const [tab, setTab] = useState<string>("home");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [previewHtmlKey, setPreviewHtmlKey] = useState<string | null>(null);

  const [layout, setLayout] = useState<StorefrontLayoutId>(DEFAULT_LAYOUT);
  const [palette, setPalette] = useState<ThemePalette>(DEFAULT_PALETTE);
  const [themeLoading, setThemeLoading] = useState(false);

  useEffect(() => {
    fetchCmsContent()
      .then((res) => setFields(res.fields))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load CMS"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (tab !== "theme") return;
    setThemeLoading(true);
    fetchAdminSettings()
      .then((s) => {
        setLayout(normalizeStorefrontLayout(s.storefrontLayout));
        setPalette({
          background: normalizeHex(s.themeBackground, DEFAULT_PALETTE.background),
          foreground: normalizeHex(s.themeForeground, DEFAULT_PALETTE.foreground),
          primary: normalizeHex(s.themePrimary, DEFAULT_PALETTE.primary),
          surface: normalizeHex(s.themeSurface, DEFAULT_PALETTE.surface),
          accent: normalizeHex(s.themeAccent, DEFAULT_PALETTE.accent),
        });
      })
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load theme"))
      .finally(() => setThemeLoading(false));
  }, [tab]);

  const visible = useMemo(() => fields.filter((f) => f.group === tab), [fields, tab]);
  const seoFields = visible.filter((f) => f.seo);
  const contentFields = visible.filter((f) => !f.seo);

  const setValue = (key: string, value: string) => {
    setFields((prev) => prev.map((f) => (f.key === key ? { ...f, value } : f)));
  };

  const onSave = async () => {
    setBusy(true);
    try {
      const entries = Object.fromEntries(
        fields.filter((f) => f.group === tab).map((f) => [f.key, f.value]),
      );
      const next = await saveCmsContent({ data: { entries } });
      setFields(next.fields);
      toast.success(`${CMS_GROUPS.find((g) => g.id === tab)?.label ?? "Page"} saved.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  };

  const onSaveTheme = async () => {
    setBusy(true);
    try {
      const next = await saveSettings({
        data: {
          storefrontLayout: layout,
          themeBackground: palette.background,
          themeForeground: palette.foreground,
          themePrimary: palette.primary,
          themeSurface: palette.surface,
          themeAccent: palette.accent,
        },
      });
      setLayout(normalizeStorefrontLayout(next.storefrontLayout));
      setPalette({
        background: next.themeBackground,
        foreground: next.themeForeground,
        primary: next.themePrimary,
        surface: next.themeSurface,
        accent: next.themeAccent,
      });
      toast.success("Theme saved. Open the storefront to see it.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PortalShell role="admin" title="CMS">
      <p className="text-sm text-muted-foreground max-w-[56ch] mb-6">
        Edit page copy, SEO, legal HTML, and the public storefront theme (layouts + colors). Meal
        titles stay under Daily meals.
      </p>

      <div className="flex flex-wrap gap-2 mb-6">
        {CMS_GROUPS.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setTab(g.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              tab === g.id
                ? "bg-primary text-primary-foreground"
                : "ring-1 ring-hairline text-muted-foreground hover:text-foreground"
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {tab === "theme" ? (
        themeLoading ? (
          <p className="text-sm text-muted-foreground">Loading theme…</p>
        ) : (
          <ThemePanel
            layout={layout}
            palette={palette}
            busy={busy}
            onLayoutChange={(id) => {
              setLayout(id);
              const meta = STOREFRONT_LAYOUTS.find((l) => l.id === id);
              if (meta) setPalette(getPresetById(meta.paletteId).palette);
            }}
            onPaletteChange={setPalette}
            onPreset={(id) => setPalette(getPresetById(id).palette)}
            onReset={() => {
              setLayout(DEFAULT_LAYOUT);
              setPalette(DEFAULT_PALETTE);
            }}
            onSave={() => void onSaveTheme()}
          />
        )
      ) : loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <div className="space-y-6 max-w-3xl">
          {seoFields.length > 0 && (
            <section className="rounded-2xl ring-1 ring-hairline bg-card p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-medium">SEO</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Title tag, meta description, and social share text for search engines and link
                  previews.
                </p>
              </div>
              {seoFields.map((f) => (
                <FieldEditor
                  key={f.key}
                  field={f}
                  onChange={(v) => setValue(f.key, v)}
                  previewHtmlKey={previewHtmlKey}
                  setPreviewHtmlKey={setPreviewHtmlKey}
                />
              ))}
            </section>
          )}

          {contentFields.length > 0 && (
            <section className="rounded-2xl ring-1 ring-hairline bg-card p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-medium">Page content</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Visible copy on the site. HTML fields are sanitized on save.
                </p>
              </div>
              {contentFields.map((f) => (
                <FieldEditor
                  key={f.key}
                  field={f}
                  onChange={(v) => setValue(f.key, v)}
                  previewHtmlKey={previewHtmlKey}
                  setPreviewHtmlKey={setPreviewHtmlKey}
                />
              ))}
            </section>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => void onSave()}
            className="px-6 py-3 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save this page"}
          </button>
        </div>
      )}
    </PortalShell>
  );
}

function ThemePanel({
  layout,
  palette,
  busy,
  onLayoutChange,
  onPaletteChange,
  onPreset,
  onReset,
  onSave,
}: {
  layout: StorefrontLayoutId;
  palette: ThemePalette;
  busy: boolean;
  onLayoutChange: (id: StorefrontLayoutId) => void;
  onPaletteChange: (p: ThemePalette) => void;
  onPreset: (id: string) => void;
  onReset: () => void;
  onSave: () => void;
}) {
  const setColor = (key: keyof ThemePalette, value: string) => {
    onPaletteChange({ ...palette, [key]: value });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <section className="rounded-2xl ring-1 ring-hairline bg-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-medium">Homepage layout</h2>
            <p className="text-xs text-muted-foreground mt-1 max-w-[48ch]">
              Three compositions for how today’s plate is presented. Colors below apply across the
              public site.
            </p>
          </div>
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Preview site
            <ExternalLink className="size-3.5" />
          </a>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          {STOREFRONT_LAYOUTS.map((item) => {
            const selected = layout === item.id;
            const previewPalette = getPresetById(item.paletteId).palette;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onLayoutChange(item.id)}
                className={cn(
                  "text-left rounded-2xl ring-1 p-3 transition-all",
                  selected
                    ? "ring-foreground/40 bg-background shadow-sm"
                    : "ring-hairline hover:ring-foreground/20 bg-surface/40",
                )}
              >
                <LayoutPreview id={item.id} palette={selected ? palette : previewPalette} />
                <p className="mt-3 font-medium text-sm">{item.name}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {item.blurb}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl ring-1 ring-hairline bg-card p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-medium">Colors</h2>
          <p className="text-xs text-muted-foreground mt-1">
            Light-mode storefront palette. Dark mode keeps its own built-in tokens.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {THEME_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPreset(p.id)}
              className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-hairline hover:ring-foreground/20"
            >
              <span className="flex -space-x-1">
                {[p.palette.background, p.palette.primary, p.palette.surface].map((c) => (
                  <span
                    key={c}
                    className="size-3.5 rounded-full ring-1 ring-black/10"
                    style={{ background: c }}
                  />
                ))}
              </span>
              {p.name}
            </button>
          ))}
          <button
            type="button"
            onClick={onReset}
            className="rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Reset defaults
          </button>
        </div>

        <div
          className="rounded-xl overflow-hidden ring-1 ring-hairline"
          style={{ background: palette.background, color: palette.foreground }}
        >
          <div className="px-5 py-4 flex items-center justify-between gap-3">
            <BrandLockup link={false} size="sm" />
            <span
              className="rounded-full px-3 py-1.5 text-[11px] font-medium"
              style={{ background: palette.primary, color: contrastGuess(palette.primary) }}
            >
              Reserve Plate
            </span>
          </div>
          <div className="px-5 pb-5">
            <div
              className="h-16 rounded-lg"
              style={{ background: palette.surface }}
            />
            <p className="mt-3 text-[11px]" style={{ color: mixHint(palette.foreground, palette.background) }}>
              Live swatch — primary button, surface band, and page ground.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {(
            [
              ["background", "Background"],
              ["foreground", "Foreground"],
              ["primary", "Primary"],
              ["surface", "Surface"],
              ["accent", "Accent"],
            ] as const
          ).map(([key, label]) => (
            <ColorField
              key={key}
              label={label}
              value={palette[key]}
              onChange={(v) => setColor(key, v)}
            />
          ))}
        </div>
      </section>

      <button
        type="button"
        disabled={busy}
        onClick={onSave}
        className="px-6 py-3 rounded-full bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
      >
        {busy ? "Saving…" : "Save theme"}
      </button>
    </div>
  );
}

function LayoutPreview({ id, palette }: { id: StorefrontLayoutId; palette: ThemePalette }) {
  if (id === "ledger") {
    return (
      <div
        className="aspect-[4/3] rounded-xl overflow-hidden ring-1 ring-black/5 grid grid-cols-2"
        style={{ background: palette.background }}
      >
        <div className="m-2 rounded-lg" style={{ background: palette.surface }} />
        <div className="flex flex-col justify-center gap-1.5 p-3">
          <div className="h-1.5 w-10 rounded-full" style={{ background: palette.foreground }} />
          <div className="h-2 w-14 rounded-full opacity-80" style={{ background: palette.foreground }} />
          <div className="h-1 w-8 rounded-full opacity-40" style={{ background: palette.foreground }} />
          <div
            className="mt-2 h-4 w-12 rounded-full"
            style={{ background: palette.primary }}
          />
        </div>
      </div>
    );
  }
  if (id === "stage") {
    return (
      <div
        className="aspect-[4/3] rounded-xl overflow-hidden ring-1 ring-black/5 relative"
        style={{ background: palette.surface }}
      >
        <div
          className="absolute inset-0 opacity-90"
          style={{
            background: `linear-gradient(to top, ${palette.foreground}cc, transparent 55%), ${palette.accent}`,
          }}
        />
        <div className="absolute bottom-2 left-2 right-2 space-y-1">
          <div className="h-1.5 w-16 rounded-full bg-white/90" />
          <div className="h-3 w-10 rounded-full bg-white" />
        </div>
      </div>
    );
  }
  // orbit
  return (
    <div
      className="aspect-[4/3] rounded-xl overflow-hidden ring-1 ring-black/5 flex flex-col items-center justify-center gap-2 p-3"
      style={{ background: palette.background }}
    >
      <div className="h-1 w-12 rounded-full opacity-35" style={{ background: palette.foreground }} />
      <div className="h-2 w-16 rounded-full" style={{ background: palette.foreground }} />
      <div
        className="size-14 rounded-full mt-1 ring-1 ring-black/5"
        style={{ background: palette.surface }}
      />
      <div className="h-3 w-14 rounded-full mt-1" style={{ background: palette.primary }} />
    </div>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const safe = isHexColor(value) ? value : "#000000";
  return (
    <div>
      <label className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </label>
      <div className="mt-1.5 flex items-center gap-2">
        <input
          type="color"
          value={safe}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="size-10 shrink-0 cursor-pointer rounded-lg border border-input bg-background p-1"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => {
            if (isHexColor(value)) onChange(normalizeHex(value, value));
          }}
          spellCheck={false}
          className="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 font-mono text-sm"
          placeholder="#F9F7F2"
        />
      </div>
    </div>
  );
}

function contrastGuess(hex: string) {
  const h = hex.replace("#", "");
  if (h.length !== 6) return "#F9F7F2";
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.55 ? "#1A1814" : "#F9F7F2";
}

function mixHint(fg: string, bg: string) {
  return fg || bg;
}

function FieldEditor({
  field,
  onChange,
  previewHtmlKey,
  setPreviewHtmlKey,
}: {
  field: CmsFieldRow;
  onChange: (v: string) => void;
  previewHtmlKey: string | null;
  setPreviewHtmlKey: (k: string | null) => void;
}) {
  const showPreview = field.html && previewHtmlKey === field.key;

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
          {field.label}
          {field.html ? (
            <span className="ml-2 normal-case tracking-normal text-[10px] text-foreground/60">
              HTML
            </span>
          ) : null}
        </label>
        {field.html ? (
          <button
            type="button"
            className="text-[11px] text-muted-foreground hover:text-foreground underline underline-offset-2"
            onClick={() => setPreviewHtmlKey(showPreview ? null : field.key)}
          >
            {showPreview ? "Edit HTML" : "Preview"}
          </button>
        ) : null}
      </div>
      {(field.hint || field.html) && (
        <p className="text-[11px] text-muted-foreground mt-1">
          {field.hint || CMS_HTML_HINT}
          {field.html && field.hint ? ` ${CMS_HTML_HINT}` : null}
        </p>
      )}
      {showPreview ? (
        <div
          className="mt-1.5 rounded-xl border border-input bg-background px-4 py-3 text-sm prose-cms min-h-[8rem] [&_h2]:font-display [&_h2]:text-lg [&_h2]:mt-4 [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5"
          dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(field.value) }}
        />
      ) : field.multiline || field.html ? (
        <textarea
          value={field.value}
          onChange={(e) => onChange(e.target.value)}
          rows={field.html ? 16 : field.key.includes("seo_") ? 3 : 3}
          spellCheck={!field.html}
          className={`mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm ${
            field.html ? "font-mono text-xs leading-relaxed" : ""
          }`}
          placeholder={field.html ? "<h2>Heading</h2>\n<p>Paragraph…</p>" : undefined}
        />
      ) : (
        <input
          type="text"
          value={field.value}
          onChange={(e) => onChange(e.target.value)}
          className="mt-1.5 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm"
        />
      )}
      {field.key.endsWith("seo_title") && field.value.length > 0 ? (
        <p
          className={`text-[10px] mt-1 ${
            field.value.length > 60 ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground"
          }`}
        >
          {field.value.length} characters{field.value.length > 60 ? " (long for Google titles)" : ""}
        </p>
      ) : null}
      {field.key.endsWith("seo_description") && field.value.length > 0 ? (
        <p
          className={`text-[10px] mt-1 ${
            field.value.length > 160
              ? "text-amber-700 dark:text-amber-400"
              : "text-muted-foreground"
          }`}
        >
          {field.value.length} characters
          {field.value.length > 160 ? " (long for meta descriptions)" : ""}
        </p>
      ) : null}
    </div>
  );
}
