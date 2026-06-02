export type PortalRole = "admin" | "staff";

const STORAGE_KEY = "tt_portal_role";

export function getPortalRole(): PortalRole | null {
  if (typeof window === "undefined") return null;
  const v = sessionStorage.getItem(STORAGE_KEY);
  return v === "admin" || v === "staff" ? v : null;
}

export function setPortalRole(role: PortalRole) {
  sessionStorage.setItem(STORAGE_KEY, role);
}

export function clearPortalRole() {
  sessionStorage.removeItem(STORAGE_KEY);
}

/** Demo credentials — replace with MySQL-backed auth later */
export const DEMO_ACCOUNTS = {
  admin: { email: "admin@tabletheory.com", password: "admin123" },
  staff: { email: "care@tabletheory.com", password: "staff123" },
} as const;

export function verifyPortalLogin(
  role: PortalRole,
  email: string,
  password: string,
): boolean {
  const account = DEMO_ACCOUNTS[role];
  return (
    email.trim().toLowerCase() === account.email &&
    password === account.password
  );
}
