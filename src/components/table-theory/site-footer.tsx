import { instagramHref, whatsappHref } from "@/lib/social-links";

export function SiteFooter({
  siteName = "Table Theory",
  tagline,
  instagramUrl,
  whatsappPhone,
}: {
  siteName?: string;
  tagline: string;
  instagramUrl: string;
  whatsappPhone: string;
}) {
  const ig = instagramHref(instagramUrl);
  const wa = whatsappHref(whatsappPhone);

  return (
    <footer className="border-t border-hairline px-6 py-14">
      <div className="max-w-screen-xl mx-auto flex flex-col md:flex-row justify-between items-start gap-10">
        <div className="space-y-3">
          <span className="font-display font-semibold tracking-tight text-lg">{siteName}</span>
          <p className="text-sm text-muted-foreground max-w-[32ch]">{tagline}</p>
        </div>
        <div className="grid grid-cols-2 gap-16 sm:gap-24">
          <FooterCol
            title="Connect"
            items={[
              { label: "Instagram", href: ig, external: true },
              { label: "WhatsApp", href: wa, external: true },
            ]}
          />
          <FooterCol
            title="Legal"
            items={[
              { label: "Privacy", href: "/privacy" },
              { label: "Terms", href: "/terms" },
              { label: "Team portal", href: "/portal" },
            ]}
          />
        </div>
      </div>
      <div className="max-w-screen-xl mx-auto mt-12 pt-6 border-t border-hairline flex justify-between items-center text-[10px] text-muted-foreground uppercase tracking-widest">
        <p>© {new Date().getFullYear()} {siteName}</p>
        <p>Served Daily</p>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  items,
}: {
  title: string;
  items: { label: string; href: string; external?: boolean }[];
}) {
  return (
    <div className="space-y-4">
      <h5 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        {title}
      </h5>
      <ul className="text-sm space-y-2 text-foreground/80">
        {items.map((it) => (
          <li key={it.label}>
            <a
              href={it.href}
              {...(it.external ? { target: "_blank", rel: "noreferrer" } : {})}
              className="hover:text-foreground transition-colors"
            >
              {it.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
