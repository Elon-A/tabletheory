import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PortalShell } from "@/components/portal/portal-shell";
import { fetchCmsContent, saveCmsContent } from "@/lib/api/backend.functions";
import { CMS_GROUPS } from "@/lib/cms";
import { CMS_HTML_HINT, sanitizeCmsHtml } from "@/lib/sanitize-html";
import { toast } from "sonner";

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

  useEffect(() => {
    fetchCmsContent()
      .then((res) => setFields(res.fields))
      .catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load CMS"))
      .finally(() => setLoading(false));
  }, []);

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

  return (
    <PortalShell role="admin" title="CMS">
      <p className="text-sm text-muted-foreground max-w-[56ch] mb-6">
        Edit page copy, SEO title tags / meta descriptions, and HTML for long legal pages. Meal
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

      {loading ? (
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
