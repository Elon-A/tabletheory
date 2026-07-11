/** Build a wa.me link from a phone display string. */
export function whatsappHref(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (!digits) return "#";
  return `https://wa.me/${digits}`;
}

/** Normalize Instagram URL for footer links. */
export function instagramHref(url: string): string {
  const raw = (url || "").trim();
  if (!raw || raw === "#") return "#";
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("@")) return `https://www.instagram.com/${raw.slice(1)}`;
  if (raw.includes("instagram.com")) return `https://${raw.replace(/^\/\//, "")}`;
  return `https://www.instagram.com/${raw.replace(/^\//, "")}`;
}
