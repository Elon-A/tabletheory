import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Toaster } from "@/components/ui/sonner";
import { SiteNav } from "@/components/table-theory/site-nav";
import { OrderSheet } from "@/components/table-theory/order-sheet";
import { getPost, posts } from "@/lib/posts";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = getPost(params.slug);
    if (!post) throw notFound();
    return post;
  },
  head: ({ loaderData, params }) => {
    const post = loaderData;
    if (!post) return { meta: [{ title: "Journal — Table Theory" }] };
    return {
      meta: [
        { title: `${post.title} — Table Theory` },
        { name: "description", content: post.excerpt },
        { property: "og:title", content: post.title },
        { property: "og:description", content: post.excerpt },
        { property: "og:type", content: "article" },
        { property: "og:url", content: `/blog/${params.slug}` },
      ],
      links: [{ rel: "canonical", href: `/blog/${params.slug}` }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: post.title,
            description: post.excerpt,
            datePublished: post.date,
            author: { "@type": "Organization", name: "Table Theory" },
          }),
        },
      ],
    };
  },
  component: PostPage,
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center px-6 text-center">
      <div>
        <h1 className="font-display text-3xl">Post not found</h1>
        <Link to="/blog" className="text-sm text-muted-foreground underline mt-4 inline-block">
          Back to journal
        </Link>
      </div>
    </div>
  ),
});

function PostPage() {
  const post = Route.useLoaderData();
  const [sheetOpen, setSheetOpen] = useState(false);
  const others = posts.filter((p) => p.slug !== post.slug).slice(0, 2);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteNav onReserve={() => setSheetOpen(true)} />

      <main className="pt-24">
        <article className="px-6 pt-12 pb-20">
          <div className="max-w-2xl mx-auto">
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="size-3" />
              Journal
            </Link>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground mt-10">
              {post.topic} · {post.readMinutes} min read · {post.date}
            </p>
            <h1 className="font-display text-3xl md:text-5xl font-medium tracking-tight text-balance leading-[1.08] mt-4">
              {post.title}
            </h1>
            <p className="text-muted-foreground leading-relaxed text-pretty mt-6 text-lg">
              {post.excerpt}
            </p>

            <div className="mt-12 space-y-6 text-foreground/85 leading-[1.75] text-pretty">
              {post.body.map((para: string, i: number) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            <div className="mt-16 pt-10 border-t border-hairline">
              <p className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
                Continue reading
              </p>
              <ul className="mt-6 space-y-5">
                {others.map((p) => (
                  <li key={p.slug}>
                    <Link
                      to="/blog/$slug"
                      params={{ slug: p.slug }}
                      className="font-display text-xl hover:underline underline-offset-4 decoration-foreground/30"
                    >
                      {p.title}
                    </Link>
                    <p className="text-sm text-muted-foreground mt-1">{p.excerpt}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </article>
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
