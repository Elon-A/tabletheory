import { createFileRoute } from "@tanstack/react-router";
import { LegalPageShell } from "@/components/table-theory/legal-page-shell";
import { fetchLegalPage } from "@/lib/api/backend.functions";
import { cmsDefaults, cmsSeoMeta } from "@/lib/cms";
import { pageSeoHead } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: ({ loaderData }) => {
    const seo = cmsSeoMeta(loaderData?.cms ?? cmsDefaults(), "privacy");
    return pageSeoHead({
      title: seo.title,
      description: seo.description,
      path: "/privacy",
    });
  },
  loader: async () => {
    try {
      return await fetchLegalPage({ data: { page: "privacy" } });
    } catch {
      return null;
    }
  },
  component: PrivacyPage,
});

function PrivacyPage() {
  const data = Route.useLoaderData();
  const defaults = cmsDefaults();
  const cms = data?.cms ?? {};
  const settings = data?.settings;

  return (
    <LegalPageShell
      title={cms["privacy.title"] || defaults["privacy.title"]}
      intro={cms["privacy.intro"] || defaults["privacy.intro"]}
      body={cms["privacy.body"] || defaults["privacy.body"]}
      siteName={settings?.siteName || "Table Theory"}
      tagline={data?.footerTagline || defaults["home.footer_tagline"]}
      instagramUrl={settings?.instagramUrl || ""}
      whatsappPhone={settings?.whatsappPhone || ""}
    />
  );
}
