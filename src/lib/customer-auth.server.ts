import { useSession } from "@tanstack/react-start/server";
import { loadEnvFile } from "./env.server";

export type CustomerAuthUser = {
  customerId: number;
  name: string;
  phone: string | null;
  email: string | null;
};

const SESSION_NAME = "tt_customer_session";
const MAX_AGE_SEC = 60 * 60 * 24 * 30;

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

export async function createCustomerSession(user: CustomerAuthUser) {
  const session = await useSession<CustomerAuthUser>(sessionConfig());
  await session.update({
    customerId: user.customerId,
    name: user.name,
    phone: user.phone,
    email: user.email,
  });
}

export async function clearCustomerSession() {
  const session = await useSession<CustomerAuthUser>(sessionConfig());
  await session.clear();
}

export async function getCustomerAuthUser(): Promise<CustomerAuthUser | null> {
  try {
    const session = await useSession<CustomerAuthUser>(sessionConfig());
    const data = session.data;
    if (!data?.customerId) return null;
    return {
      customerId: data.customerId,
      name: data.name ?? "",
      phone: data.phone ?? null,
      email: data.email ?? null,
    };
  } catch {
    return null;
  }
}

export async function requireCustomerAuth(): Promise<CustomerAuthUser> {
  const user = await getCustomerAuthUser();
  if (!user) {
    const err = new Error("Please sign in to continue.");
    (err as Error & { status?: number }).status = 401;
    throw err;
  }
  return user;
}
