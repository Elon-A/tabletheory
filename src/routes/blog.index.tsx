import { createFileRoute, Link } from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";
import { SiteNav } from "@/components/table-theory/site-nav";
import { OrderSheet } from "@/components/table-theory/order-sheet";
import { posts } from "@/lib/posts";
import { useState } from "react";

export const Route = createFileRoute("/blog/")({
  head: () => ({
    meta: [
      { title: "Journal — Table Theory" },
      {
        name: "description",
        content:
          "Notes from the kitchen on outside catering, office meal delivery, and the case for a simpler daily plate.",
      },
      { property: "og:title", content: "Journal — Table Theory" },
      {
        property: "og:description",
        content:
          "Notes from the kitchen on outside catering, office meal delivery, and the simpler daily plate.",
      },
      { property: "og:url", content: "/blog" },
    ],
    links: [{ rel: "canonical", href: "/blog" }],
  }),
  component: BlogIndex,
});

function BlogIndex() {
  const [sheetOpen, setSheetOpen] = useState(false);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav onReserve={() => setSheetOpen(true)} />

      <main className="pt-24">
        <section className="px-6 pt-12 pb-16">
          <div className="max-w-screen-lg mx-auto">
            <p className="text-[11px] font-medium uppercase tracking-[0.25em] text-muted-foreground mb-4">
              Journal
            </p>
            <h1 className="font-display text-4xl md:text-5xl font-medium tracking-tight text-balance leading-[1.05] max-w-[20ch]">
              Notes from the kitchen.
            </h1>
            <p className="text-muted-foreground leading-relaxed mt-6 max-w-[52ch]">
              Short essays on outside catering, office meal delivery, and why we believe a single,
              considered plate is the most generous thing a kitchen can offer.
            </p>
          </div>
        </section>

        <section className="px-6 pb-28">
          <div className="max-w-screen-lg mx-auto divide-y divide-hairline border-y border-hairline">
            {posts.map((p) => (
              <Link
                key={p.slug}
                to="/blog/$slug"
                params={{ slug: p.slug }}
                className="grid md:grid-cols-[1fr_auto] gap-6 py-10 group items-baseline"
              >
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
                    {p.topic} · {p.readMinutes} min read
                  </p>
                  <h2 className="font-display text-2xl md:text-3xl font-medium tracking-tight mt-3 group-hover:underline underline-offset-4 decoration-foreground/30">
                    {p.title}
                  </h2>
                  <p className="text-muted-foreground leading-relaxed mt-3 max-w-[60ch]">
                    {p.excerpt}
                  </p>
                </div>
                <p className="text-[11px] text-muted-foreground uppercase tracking-widest md:text-right">
                  {p.date}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline px-6 py-14">
        <div className="max-w-screen-xl mx-auto text-[10px] text-muted-foreground uppercase tracking-widest">
          © 2026 Table Theory · Served Daily
        </div>
      </footer>

      <OrderSheet open={sheetOpen} onOpenChange={setSheetOpen} />
      <Toaster position="top-center" />
    </div>
  );
}
