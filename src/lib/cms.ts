export type CmsField = {
  key: string;
  group: string;
  label: string;
  multiline: boolean;
  /** Allow HTML in the editor; rendered after sanitization */
  html?: boolean;
  /** SEO / meta fields shown in a separate block in the CMS UI */
  seo?: boolean;
  hint?: string;
  defaultValue: string;
};

const TERMS_BODY_HTML = `<h2>Orders &amp; availability</h2>
<p>Daily plates are limited. Placing a reservation does not guarantee fulfilment if the kitchen has reached capacity or ingredients are unavailable. We will contact you promptly if we cannot fulfil your order.</p>

<h2>Payments</h2>
<p>Cash on delivery may be limited to a small number of plates. Mobile Money and card payments (where offered) must use the order number as the payment reference. Orders may be held until payment is confirmed.</p>

<h2>Delivery</h2>
<p>Provide an accurate delivery area and details. Failed delivery attempts due to unreachable addresses or phones may forfeit prepaid amounts except where we agree otherwise.</p>

<h2>Cancellations</h2>
<p>Contact the kitchen as soon as possible. Same-day cancellations may not be refundable once prep has started.</p>

<h2>Allergens</h2>
<p>Menus list common allergens; tell us about severe allergies when ordering. Cross-contact in a working kitchen cannot be fully ruled out.</p>

<h2>Liability</h2>
<p>To the fullest extent permitted by law, Table Theory is not liable for indirect or consequential loss arising from delayed or incomplete delivery.</p>

<h2>Changes</h2>
<p>We may update these terms; the version on this page applies to new orders.</p>`;

const PRIVACY_BODY_HTML = `<h2>What we collect</h2>
<p>Name, phone number, email (if provided), delivery address details, order history, and payment method metadata (not full card numbers when using online gateways such as Flutterwave or Pesapal). If you sign in with Google or Meta, we receive the profile details those providers share with us.</p>

<h2>How we use it</h2>
<p>To fulfil and confirm orders, contact you about delivery, improve the service, prevent fraud, and send order-related messages (WhatsApp/email when enabled).</p>

<h2>Sharing</h2>
<p>We share data with payment processors, delivery riders/staff, and infrastructure providers only as needed to run the service. We do not sell your personal data.</p>

<h2>Retention</h2>
<p>Order and account records are kept as long as needed for operations, accounting, and legal requirements.</p>

<h2>Your choices</h2>
<p>Update your account details anytime. Contact the kitchen to request correction or deletion where the law allows; some order records may need to be retained.</p>

<h2>Contact</h2>
<p>Questions about privacy: use the kitchen phone or WhatsApp listed on the site.</p>`;

/** Editable storefront copy. Keys are stable; defaults apply when DB is empty. */
export const CMS_FIELDS: CmsField[] = [
  // Home — SEO first in UI grouping via seo flag
  {
    key: "home.seo_title",
    group: "home",
    label: "SEO title tag",
    multiline: false,
    seo: true,
    hint: "Browser tab / Google title. Aim for under ~60 characters.",
    defaultValue: "Table Theory | The science of taste, the art of service.",
  },
  {
    key: "home.seo_description",
    group: "home",
    label: "SEO meta description",
    multiline: true,
    seo: true,
    hint: "Shown in search results. Aim for under ~155 characters.",
    defaultValue:
      "The science of taste, the art of service. A daily fixed-meal delivery: one dish, prepared with intention, delivered to your door.",
  },
  {
    key: "home.brand_slogan",
    group: "home",
    label: "Brand slogan",
    multiline: false,
    hint: "Shown under the brand on Ledger/Stage, in the philosophy section, and as the footer tagline fallback.",
    defaultValue: "The science of taste, the art of service.",
  },
  {
    key: "home.seo_og_title",
    group: "home",
    label: "Social share title (Open Graph)",
    multiline: false,
    seo: true,
    hint: "Optional. Falls back to the SEO title tag if blank.",
    defaultValue: "",
  },
  {
    key: "home.seo_og_description",
    group: "home",
    label: "Social share description",
    multiline: true,
    seo: true,
    hint: "Optional. Falls back to the meta description if blank.",
    defaultValue: "",
  },
  {
    key: "home.service_eyebrow",
    group: "home",
    label: "Hero eyebrow",
    multiline: false,
    defaultValue: "Today's Service",
  },
  {
    key: "home.order_cutoff_message",
    group: "home",
    label: "Today's order cut-off message",
    multiline: false,
    hint: "Shown on the homepage and checkout. Use {{time}} for the cut-off clock (from Settings).",
    defaultValue: "Order by {{time}} for today's plate",
  },
  {
    key: "home.catering_eyebrow",
    group: "home",
    label: "Catering eyebrow",
    multiline: false,
    defaultValue: "Outside Catering",
  },
  {
    key: "home.catering_title",
    group: "home",
    label: "Catering headline",
    multiline: true,
    defaultValue: "Hosting more than yourself? We cater offices, launches, and private dinners.",
  },
  {
    key: "home.catering_body",
    group: "home",
    label: "Catering body",
    multiline: true,
    defaultValue:
      "Tight, considered menus for 10 to 500 guests. The kitchen brings the dish and finishes it in your room.",
  },
  {
    key: "home.philosophy_eyebrow",
    group: "home",
    label: "Philosophy eyebrow",
    multiline: false,
    defaultValue: "The Philosophy",
  },
  {
    key: "home.philosophy_title",
    group: "home",
    label: "Philosophy headline",
    multiline: true,
    defaultValue: "The science of taste, the art of service.",
  },
  {
    key: "home.philosophy_body",
    group: "home",
    label: "Philosophy body",
    multiline: true,
    defaultValue:
      "By focusing our entire kitchen on a single dish every day, we achieve a level of precision and freshness that traditional menus cannot match. Quiet, intentional dining, delivered to your door.",
  },
  {
    key: "home.pillar_ritual_title",
    group: "home",
    label: "Pillar 1 title",
    multiline: false,
    defaultValue: "Daily Ritual",
  },
  {
    key: "home.pillar_ritual_body",
    group: "home",
    label: "Pillar 1 body",
    multiline: true,
    defaultValue: "New menu revealed at 6:00 PM every evening for the following day's service.",
  },
  {
    key: "home.pillar_local_title",
    group: "home",
    label: "Pillar 2 title",
    multiline: false,
    defaultValue: "Local Focus",
  },
  {
    key: "home.pillar_local_body",
    group: "home",
    label: "Pillar 2 body",
    multiline: true,
    defaultValue: "Ingredients sourced exclusively from regenerative farms within a 50km radius.",
  },
  {
    key: "home.pillar_circular_title",
    group: "home",
    label: "Pillar 3 title",
    multiline: false,
    defaultValue: "Circular Design",
  },
  {
    key: "home.pillar_circular_body",
    group: "home",
    label: "Pillar 3 body",
    multiline: true,
    defaultValue: "Every delivery arrives in compostable housing designed to minimise our footprint.",
  },
  {
    key: "home.journal_eyebrow",
    group: "home",
    label: "Journal eyebrow",
    multiline: false,
    defaultValue: "From the Journal",
  },
  {
    key: "home.journal_title",
    group: "home",
    label: "Journal headline",
    multiline: true,
    defaultValue: "Notes on catering, office lunch, and quiet meals.",
  },
  {
    key: "home.contact_eyebrow",
    group: "home",
    label: "Contact eyebrow",
    multiline: false,
    defaultValue: "Special Orders",
  },
  {
    key: "home.contact_title",
    group: "home",
    label: "Contact headline",
    multiline: true,
    defaultValue: "For anything outside the daily plate, call the kitchen directly.",
  },
  {
    key: "home.hours",
    group: "home",
    label: "Hours",
    multiline: false,
    defaultValue: "Tue – Sun · 10:00 – 21:00",
  },
  {
    key: "home.address",
    group: "home",
    label: "Address",
    multiline: false,
    defaultValue: "14 Acacia Avenue, Kololo, Kampala",
  },
  {
    key: "home.footer_tagline",
    group: "home",
    label: "Footer tagline",
    multiline: true,
    hint: "Defaults to the brand slogan. Override here for a longer footer line if you want.",
    defaultValue: "The science of taste, the art of service.",
  },
  // Terms
  {
    key: "terms.seo_title",
    group: "terms",
    label: "SEO title tag",
    multiline: false,
    seo: true,
    hint: "Browser tab / Google title.",
    defaultValue: "Terms of Service | Table Theory",
  },
  {
    key: "terms.seo_description",
    group: "terms",
    label: "SEO meta description",
    multiline: true,
    seo: true,
    defaultValue: "Terms governing Table Theory daily plate and catering orders.",
  },
  {
    key: "terms.title",
    group: "terms",
    label: "Page title",
    multiline: false,
    defaultValue: "Terms of Service",
  },
  {
    key: "terms.intro",
    group: "terms",
    label: "Intro",
    multiline: true,
    defaultValue:
      "These terms govern your use of the Table Theory website and daily plate / catering orders. By placing an order you agree to the following.",
  },
  {
    key: "terms.body",
    group: "terms",
    label: "Full terms",
    multiline: true,
    html: true,
    hint: "Use HTML for headings, lists, and links.",
    defaultValue: TERMS_BODY_HTML,
  },
  // Privacy
  {
    key: "privacy.seo_title",
    group: "privacy",
    label: "SEO title tag",
    multiline: false,
    seo: true,
    hint: "Browser tab / Google title.",
    defaultValue: "Privacy Policy | Table Theory",
  },
  {
    key: "privacy.seo_description",
    group: "privacy",
    label: "SEO meta description",
    multiline: true,
    seo: true,
    defaultValue: "How Table Theory collects and uses your information.",
  },
  {
    key: "privacy.title",
    group: "privacy",
    label: "Page title",
    multiline: false,
    defaultValue: "Privacy Policy",
  },
  {
    key: "privacy.intro",
    group: "privacy",
    label: "Intro",
    multiline: true,
    defaultValue:
      "We respect your privacy. This policy explains what we collect when you order or create an account, and how we use it.",
  },
  {
    key: "privacy.body",
    group: "privacy",
    label: "Full policy",
    multiline: true,
    html: true,
    hint: "Use HTML for headings, lists, and links.",
    defaultValue: PRIVACY_BODY_HTML,
  },
  // Catering (SEO + optional page copy hooks later)
  {
    key: "catering.seo_title",
    group: "catering",
    label: "SEO title tag",
    multiline: false,
    seo: true,
    defaultValue: "Outside Catering | Table Theory",
  },
  {
    key: "catering.seo_description",
    group: "catering",
    label: "SEO meta description",
    multiline: true,
    seo: true,
    defaultValue:
      "Considered outside catering for offices, launches and private gatherings in Kampala. Tight menus, finished on-site, delivered with care.",
  },
  {
    key: "catering.seo_og_title",
    group: "catering",
    label: "Social share title (Open Graph)",
    multiline: false,
    seo: true,
    hint: "Optional. Falls back to the SEO title tag if blank.",
    defaultValue: "",
  },
  {
    key: "catering.seo_og_description",
    group: "catering",
    label: "Social share description",
    multiline: true,
    seo: true,
    hint: "Optional. Falls back to the meta description if blank.",
    defaultValue: "",
  },
  // Menu archive
  {
    key: "menu.seo_title",
    group: "menu",
    label: "SEO title tag",
    multiline: false,
    seo: true,
    defaultValue: "This Week's Menu | Table Theory",
  },
  {
    key: "menu.seo_description",
    group: "menu",
    label: "SEO meta description",
    multiline: true,
    seo: true,
    defaultValue:
      "See this week's fixed plates from Table Theory: what was served and what's still open to reserve.",
  },
  {
    key: "menu.title",
    group: "menu",
    label: "Page title",
    multiline: false,
    defaultValue: "This week's menu",
  },
  {
    key: "menu.intro",
    group: "menu",
    label: "Intro",
    multiline: true,
    defaultValue:
      "One plate a day. Browse what the kitchen is cooking this week, including past services and plates still open to reserve.",
  },
];

export const CMS_GROUPS = [
  { id: "home", label: "Home" },
  { id: "terms", label: "Terms" },
  { id: "theme", label: "Theme" },
  { id: "privacy", label: "Privacy" },
  { id: "catering", label: "Catering" },
  { id: "menu", label: "Weekly menu" },
] as const;

export function cmsDefaults(): Record<string, string> {
  return Object.fromEntries(CMS_FIELDS.map((f) => [f.key, f.defaultValue]));
}

export function cmsSeoMeta(
  map: Record<string, string>,
  prefix: "home" | "terms" | "privacy" | "catering" | "menu",
): {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
} {
  const defaults = cmsDefaults();
  const title = (map[`${prefix}.seo_title`] || defaults[`${prefix}.seo_title`] || "").trim();
  const description = (
    map[`${prefix}.seo_description`] ||
    defaults[`${prefix}.seo_description`] ||
    ""
  ).trim();
  const ogTitle = (map[`${prefix}.seo_og_title`] || "").trim() || title;
  const ogDescription = (map[`${prefix}.seo_og_description`] || "").trim() || description;
  return { title, description, ogTitle, ogDescription };
}
