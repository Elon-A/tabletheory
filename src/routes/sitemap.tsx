import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteNav } from "@/components/table-theory/site-nav";
import { BrandLockup } from "@/components/table-theory/brand-lockup";
import { OrderSheet } from "@/components/table-theory/order-sheet";
import { posts } from "@/lib/posts";
import { pageSeoHead, PUBLIC_SITEMAP_PATHS } from "@/lib/seo";
import { useState } from "react";

export const Route = createFileRoute("/sitemap")({
  head: () =>
    pageSeoHead({
      title: "Sitemap — Table Theory",
      description:
        "Find the main pages on Table Theory: today's plate, this week's menu, catering, journal, account, and policies.",
      path: "/sitemap",
    }),
  component: SitemapPage,
});

const PRIMARY = PUBLIC_SITEMAP_PATHS.filter((p) =>
  ["/", "/menu", "/catering", "/blog", "/account"].includes(p.path),
);
const LEGAL = PUBLIC_SITEMAP_PATHS.filter((p) => ["/privacy", "/terms"].includes(p.path));

function SitemapPage() {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav onReserve={() => setSheetOpen(true)} />
      <main className="pt-24 px-6 pb-20">
        <div className="max-w-screen-md mx-auto">
          <BrandLockup link={false} size="md" />
          <h1 className="mt-8 font-display text-3xl md:text-4xl font-medium tracking-tight">
            Sitemap
          </h1>
          <p className="mt-3 text-sm text-muted-foreground max-w-[42ch]">
            The main public pages on Table Theory — the ones we want guests (and search engines) to
            find first.
          </p>

          <section className="mt-12">
            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground mb-4">
              Explore
            </h2>
            <ul className="space-y-3">
              {PRIMARY.map((p) => (
                <li key={p.path}>
                  <a href={p.path} className="text-base font-medium hover:underline underline-offset-4">
                    {p.title}
                  </a>
                  <span className="ml-3 text-xs text-muted-foreground">
                    {p.path === "/" ? "/" : p.path}
                  </span>
                </li>
              ))}
              <li>
                <a href="/#contact" className="text-base font-medium hover:underline underline-offset-4">
                  Contact
                </a>
                <span className="ml-3 text-xs text-muted-foreground">/#contact</span>
              </li>
            </ul>
          </section>

          <section className="mt-12">
            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground mb-4">
              Journal
            </h2>
            <ul className="space-y-3">
              <li>
                <Link to="/blog" className="text-base font-medium hover:underline underline-offset-4">
                  All journal entries
                </Link>
              </li>
              {posts.map((p) => (
                <li key={p.slug}>
                  <Link
                    to="/blog/$slug"
                    params={{ slug: p.slug }}
                    className="text-base font-medium hover:underline underline-offset-4"
                  >
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-12">
            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground mb-4">
              Legal
            </h2>
            <ul className="space-y-3">
              {LEGAL.map((p) => (
                <li key={p.path}>
                  <a href={p.path} className="text-base font-medium hover:underline underline-offset-4">
                    {p.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
      <OrderSheet open={sheetOpen} onOpenChange={setSheetOpen} />
    </div>
  );
}
