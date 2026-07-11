import { Link } from "@tanstack/react-router";
import { SiteNav } from "@/components/table-theory/site-nav";
import { SiteFooter } from "@/components/table-theory/site-footer";
import { looksLikeHtml, sanitizeCmsHtml } from "@/lib/sanitize-html";

/** Shared layout for legal / static CMS pages. */
export function LegalPageShell({
  title,
  intro,
  body,
  siteName,
  tagline,
  instagramUrl,
  whatsappPhone,
}: {
  title: string;
  intro: string;
  body: string;
  siteName: string;
  tagline: string;
  instagramUrl: string;
  whatsappPhone: string;
}) {
  const html = looksLikeHtml(body);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <SiteNav
        onReserve={() => {
          window.location.href = "/";
        }}
      />
      <main className="flex-1 pt-28 pb-20 px-6">
        <article className="max-w-2xl mx-auto">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mb-4">
            Legal
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-medium tracking-tight text-balance leading-tight">
            {title}
          </h1>
          {intro ? (
            <p className="mt-6 text-muted-foreground leading-relaxed text-pretty">{intro}</p>
          ) : null}

          {html ? (
            <div
              className="mt-12 space-y-4 text-sm text-foreground/85 leading-relaxed [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-medium [&_h2]:tracking-tight [&_h2]:mt-10 [&_h2]:mb-3 [&_h3]:font-medium [&_h3]:mt-8 [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline [&_a]:underline-offset-4 [&_li]:my-1"
              dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(body) }}
            />
          ) : (
            <div className="mt-12 space-y-10">
              {parseSections(body).map((sec) => (
                <section key={sec.heading + sec.paragraphs[0]?.slice(0, 24)}>
                  {sec.heading ? (
                    <h2 className="font-display text-xl font-medium tracking-tight mb-3">
                      {sec.heading}
                    </h2>
                  ) : null}
                  <div className="space-y-3">
                    {sec.paragraphs.map((p) => (
                      <p key={p.slice(0, 40)} className="text-sm text-foreground/85 leading-relaxed">
                        {p}
                      </p>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          <p className="mt-14 text-sm text-muted-foreground">
            <Link to="/" className="underline underline-offset-4 hover:text-foreground">
              ← Back to Table Theory
            </Link>
          </p>
        </article>
      </main>
      <SiteFooter
        siteName={siteName}
        tagline={tagline}
        instagramUrl={instagramUrl}
        whatsappPhone={whatsappPhone}
      />
    </div>
  );
}

function parseSections(body: string): { heading: string; paragraphs: string[] }[] {
  const blocks = body
    .trim()
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  const out: { heading: string; paragraphs: string[] }[] = [];
  for (const block of blocks) {
    const lines = block
      .split(/\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;
    if (lines.length > 1 && lines[0].length <= 80 && !/[.!?]$/.test(lines[0])) {
      out.push({ heading: lines[0], paragraphs: lines.slice(1) });
    } else {
      out.push({ heading: "", paragraphs: [lines.join(" ")] });
    }
  }
  return out.length ? out : [{ heading: "", paragraphs: [body.trim() || ""] }];
}
