import { useSession } from "@tanstack/react-start/server";
import { loadEnvFile } from "./env.server";
import type { StaffRole } from "./types";

export type AuthUser = {
  userId: number;
  name: string;
  email: string;
  role: StaffRole;
};

export type PortalDesk = "admin" | "staff" | "rider";

const SESSION_NAME = "tt_session";
const MAX_AGE_SEC = 60 * 60 * 24 * 7;

function sessionPassword() {
  loadEnvFile();
  const secret = process.env.SESSION_SECRET ?? "";
  if (secret.length >= 32) return secret;
  return (secret || "table-theory-dev-secret").padEnd(32, "x");
}

function sessionConfig() {
  return {
    name: SESSION_NAME,
    password: sessionPassword(),
    maxAge: MAX_AGE_SEC,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    },
  };
}

export async function createAuthSession(user: AuthUser) {
  const session = await useSession<AuthUser>(sessionConfig());
  await session.update({
    userId: user.userId,
    name: user.name,
    email: user.email,
    role: user.role,
  });
}

export async function clearAuthSession() {
  const session = await useSession<AuthUser>(sessionConfig());
  await session.clear();
}

export async function getAuthUser(): Promise<AuthUser | null> {
  try {
    const session = await useSession<AuthUser>(sessionConfig());
    const data = session.data;
    if (!data?.userId || !data.email || !data.role) return null;
    return {
      userId: data.userId,
      name: data.name ?? "",
      email: data.email,
      role: data.role,
    };
  } catch {
    return null;
  }
}

export class AuthError extends Error {
  status = 401;
  constructor(message = "Authentication required.") {
    super(message);
    this.name = "AuthError";
  }
}

export class ForbiddenError extends Error {
  status = 403;
  constructor(message = "You do not have permission for this action.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export async function requireAuth(): Promise<AuthUser> {
  const user = await getAuthUser();
  if (!user) throw new AuthError();
  return user;
}

export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireAuth();
  if (user.role !== "admin") throw new ForbiddenError("Admin access required.");
  return user;
}

/** Manager or admin — block customers, force prepaid, override call rules */
export async function requireManagerOrAdmin(): Promise<AuthUser> {
  const user = await requireAuth();
  if (user.role !== "admin" && user.role !== "manager") {
    throw new ForbiddenError("Manager or admin access required.");
  }
  return user;
}

/** Any kitchen/care team member */
export async function requireStaffOrAdmin(): Promise<AuthUser> {
  const user = await requireAuth();
  if (
    user.role !== "admin" &&
    user.role !== "manager" &&
    user.role !== "staff" &&
    user.role !== "kitchen"
  ) {
    throw new ForbiddenError();
  }
  return user;
}

export async function requireRider(): Promise<AuthUser> {
  const user = await requireAuth();
  if (user.role !== "rider") {
    throw new ForbiddenError("Rider access required.");
  }
  return user;
}

export function toPortalDesk(role: StaffRole): PortalDesk {
  if (role === "admin" || role === "manager") return "admin";
  if (role === "rider") return "rider";
  return "staff";
}

export function canManageCustomerLocks(role: StaffRole) {
  return role === "admin" || role === "manager";
}

export function canConfigureNotifications(role: StaffRole) {
  return role === "admin";
}

export function canManageStaffAccounts(role: StaffRole) {
  return role === "admin" || role === "manager";
}
