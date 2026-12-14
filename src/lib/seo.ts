import { posts } from "@/lib/posts";

/** Public pages we want search engines to discover and consider for sitelinks. */
export const PUBLIC_SITEMAP_PATHS: {
  path: string;
  changefreq: "daily" | "weekly" | "monthly" | "yearly";
  priority: number;
  title: string;
}[] = [
  { path: "/", changefreq: "daily", priority: 1, title: "Home" },
  { path: "/menu", changefreq: "daily", priority: 0.9, title: "This week's menu" },
  { path: "/catering", changefreq: "weekly", priority: 0.85, title: "Outside catering" },
  { path: "/blog", changefreq: "weekly", priority: 0.75, title: "Journal" },
  { path: "/account", changefreq: "monthly", priority: 0.5, title: "Your account" },
  { path: "/privacy", changefreq: "yearly", priority: 0.3, title: "Privacy" },
  { path: "/terms", changefreq: "yearly", priority: 0.3, title: "Terms" },
  { path: "/sitemap", changefreq: "monthly", priority: 0.2, title: "Sitemap" },
];

export function siteOrigin(): string {
  const fromEnv = (process.env.APP_ORIGIN ?? "").trim().replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin.replace(/\/$/, "");
  }
  return "https://tabletheory.ug";
}

export function absoluteUrl(path: string, origin = siteOrigin()): string {
  if (!path || path === "/") return `${origin}/`;
  if (/^https?:\/\//i.test(path)) return path;
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
}

export function jsonLdScript(data: unknown) {
  return {
    type: "application/ld+json" as const,
    children: JSON.stringify(data),
  };
}

/** Organization + WebSite + primary nav — helps Google understand key destinations. */
export function siteGraphJsonLd(input?: {
  siteName?: string;
  description?: string;
  logoUrl?: string;
  phone?: string;
}) {
  const origin = siteOrigin();
  const name = input?.siteName || "Table Theory";
  const description =
    input?.description ||
    "The science of taste, the art of service. Daily fixed-meal delivery in Kampala.";
  const logo = absoluteUrl(input?.logoUrl || "/assets/tabletheory-logo.png", origin);

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${origin}/#organization`,
        name,
        url: `${origin}/`,
        logo: {
          "@type": "ImageObject",
          url: logo,
        },
        description,
        ...(input?.phone
          ? { telephone: input.phone, contactPoint: { "@type": "ContactPoint", telephone: input.phone, contactType: "customer service", areaServed: "UG" } }
          : {}),
        sameAs: [],
      },
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        url: `${origin}/`,
        name,
        description,
        publisher: { "@id": `${origin}/#organization` },
        inLanguage: "en",
      },
      {
        "@type": "ItemList",
        "@id": `${origin}/#primarynav`,
        name: "Primary navigation",
        itemListElement: [
          { "@type": "SiteNavigationElement", position: 1, name: "Home", url: absoluteUrl("/", origin) },
          { "@type": "SiteNavigationElement", position: 2, name: "This week's menu", url: absoluteUrl("/menu", origin) },
          { "@type": "SiteNavigationElement", position: 3, name: "Outside catering", url: absoluteUrl("/catering", origin) },
          { "@type": "SiteNavigationElement", position: 4, name: "Journal", url: absoluteUrl("/blog", origin) },
          { "@type": "SiteNavigationElement", position: 5, name: "Your account", url: absoluteUrl("/account", origin) },
          { "@type": "SiteNavigationElement", position: 6, name: "Contact", url: absoluteUrl("/#contact", origin) },
        ],
      },
    ],
  };
}

export function allSitemapEntries(origin = siteOrigin()) {
  const now = new Date().toISOString().slice(0, 10);
  const pages = PUBLIC_SITEMAP_PATHS.map((p) => ({
    loc: absoluteUrl(p.path, origin),
    lastmod: now,
    changefreq: p.changefreq,
    priority: p.priority,
  }));
  const journal = posts.map((p) => ({
    loc: absoluteUrl(`/blog/${p.slug}`, origin),
    lastmod: now,
    changefreq: "monthly" as const,
    priority: 0.55,
  }));
  return [...pages, ...journal];
}

/** Build meta tags for TanStack Router `head` from CMS SEO fields. */
export function pageSeoHead(input: {
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
  path?: string;
  ogType?: string;
  noindex?: boolean;
  jsonLd?: unknown;
}) {
  const title = input.title.trim();
  const description = input.description.trim();
  const ogTitle = (input.ogTitle || title).trim();
  const ogDescription = (input.ogDescription || description).trim();
  const canonical = input.path ? absoluteUrl(input.path) : undefined;

  const meta: Array<Record<string, string>> = [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: ogTitle },
    { property: "og:description", content: ogDescription },
    { property: "og:type", content: input.ogType || "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: ogTitle },
    { name: "twitter:description", content: ogDescription },
  ];

  if (canonical) {
    meta.push({ property: "og:url", content: canonical });
  }
  if (input.noindex) {
    meta.push({ name: "robots", content: "noindex, nofollow" });
  }

  return {
    meta,
    links: canonical ? [{ rel: "canonical", href: canonical }] : [],
    scripts: input.jsonLd ? [jsonLdScript(input.jsonLd)] : [],
  };
}
