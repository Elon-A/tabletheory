/** Build meta tags for TanStack Router `head` from CMS SEO fields. */
export function pageSeoHead(input: {
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
  path?: string;
  ogType?: string;
}) {
  const title = input.title.trim();
  const description = input.description.trim();
  const ogTitle = (input.ogTitle || title).trim();
  const ogDescription = (input.ogDescription || description).trim();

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

  if (input.path) {
    meta.push({ property: "og:url", content: input.path });
  }

  return {
    meta,
    links: input.path ? [{ rel: "canonical", href: input.path }] : [],
  };
}
