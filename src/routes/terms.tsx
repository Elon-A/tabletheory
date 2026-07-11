import { createFileRoute } from "@tanstack/react-router";
import { LegalPageShell } from "@/components/table-theory/legal-page-shell";
import { fetchLegalPage } from "@/lib/api/backend.functions";
import { cmsDefaults, cmsSeoMeta } from "@/lib/cms";
import { pageSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/terms")({
  head: ({ loaderData }) => {
    const seo = cmsSeoMeta(loaderData?.cms ?? cmsDefaults(), "terms");
    return pageSeoHead({
      title: seo.title,
      description: seo.description,
      path: "/terms",
    });
  },
  loader: async () => {
    try {
      return await fetchLegalPage({ data: { page: "terms" } });
    } catch {
      return null;
    }
  },
  component: TermsPage,
});

function TermsPage() {
  const data = Route.useLoaderData();
  const defaults = cmsDefaults();
  const cms = data?.cms ?? {};
  const settings = data?.settings;

  return (
    <LegalPageShell
      title={cms["terms.title"] || defaults["terms.title"]}
      intro={cms["terms.intro"] || defaults["terms.intro"]}
      body={cms["terms.body"] || defaults["terms.body"]}
      siteName={settings?.siteName || "Table Theory"}
      tagline={data?.footerTagline || defaults["home.footer_tagline"]}
      instagramUrl={settings?.instagramUrl || ""}
      whatsappPhone={settings?.whatsappPhone || ""}
    />
  );
}
