import type { RowDataPacket } from "mysql2";
import { useSession } from "@tanstack/react-start/server";
import { queryOne } from "./db.server";
import { getSessionSecret } from "./security.server";

export type CustomerAuthUser = {
  customerId: number;
  name: string;
  phone: string | null;
  email: string | null;
};

const SESSION_NAME = "tt_customer_session";
const MAX_AGE_SEC = 60 * 60 * 24 * 30;

function sessionConfig() {
  return {
    name: SESSION_NAME,
    password: getSessionSecret(),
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
  await session.clear();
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

    // Re-validate so blocks / deletions take effect without waiting for cookie expiry
    const { ensureCustomerOpsColumns } = await import("./services/customers.server");
    await ensureCustomerOpsColumns();
    const row = await queryOne<
      RowDataPacket & {
        id: number;
        name: string;
        phone: string | null;
        email: string | null;
        blocked: number | null;
      }
    >(
      `SELECT id, name, phone, email, COALESCE(blocked, 0) AS blocked
       FROM customers WHERE id = :id LIMIT 1`,
      { id: data.customerId },
    );
    if (!row || Number(row.blocked) === 1) {
      await session.clear();
      return null;
    }

    return {
      customerId: row.id,
      name: row.name ?? "",
      phone: row.phone ?? null,
      email: row.email ?? null,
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
