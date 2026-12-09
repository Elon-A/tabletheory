import { allSitemapEntries, siteOrigin } from "./seo";

function escapeXml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Serve /robots.txt and /sitemap.xml before the app router. */
export function handleSeoFiles(request: Request): Response | null {
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === "/robots.txt") {
    const origin = siteOrigin();
    const body = [
      "User-agent: *",
      "Allow: /",
      "",
      "Disallow: /admin",
      "Disallow: /admin/",
      "Disallow: /staff",
      "Disallow: /staff/",
      "Disallow: /rider",
      "Disallow: /rider/",
      "Disallow: /portal",
      "Disallow: /account/forgot-password",
      "Disallow: /account/reset-password",
      "Disallow: /api/",
      "Disallow: /auth/",
      "",
      `Sitemap: ${origin}/sitemap.xml`,
      "",
    ].join("\n");

    return new Response(body, {
      status: 200,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "public, max-age=3600",
      },
    });
  }

  if (path === "/sitemap.xml") {
    const entries = allSitemapEntries();
    const xml = [
      `<?xml version="1.0" encoding="UTF-8"?>`,
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
      ...entries.map(
        (e) =>
          `  <url>\n    <loc>${escapeXml(e.loc)}</loc>\n    <lastmod>${e.lastmod}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority.toFixed(1)}</priority>\n  </url>`,
      ),
      `</urlset>`,
      "",
    ].join("\n");

    return new Response(xml, {
      status: 200,
      headers: {
        "content-type": "application/xml; charset=utf-8",
        "cache-control": "public, max-age=3600",
      },
    });
  }

  return null;
}
