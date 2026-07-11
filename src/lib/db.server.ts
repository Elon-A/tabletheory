import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";
import process from "node:process";
import { loadEnvFile } from "./env.server";

/**
 * Persist the pool on globalThis so Vite SSR HMR does not open a new
 * connection pool on every reload (that quickly exhausts MySQL).
 */
const globalForDb = globalThis as typeof globalThis & {
  __tableTheoryMysqlPool?: Pool;
};

function dbConfig() {
  loadEnvFile();
  return {
    host: process.env.DB_HOST ?? "127.0.0.1",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "tablet",
    waitForConnections: true,
    // Keep low — XAMPP MySQL often has max_connections around 100–151,
    // and multiple Node workers must share that budget.
    connectionLimit: Number(process.env.DB_POOL_SIZE ?? 5),
    maxIdle: 2,
    idleTimeout: 30_000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10_000,
    namedPlaceholders: true,
    dateStrings: true,
  };
}

export function getPool(): Pool {
  if (!globalForDb.__tableTheoryMysqlPool) {
    globalForDb.__tableTheoryMysqlPool = mysql.createPool(dbConfig());
  }
  return globalForDb.__tableTheoryMysqlPool;
}

export async function closePool() {
  const existing = globalForDb.__tableTheoryMysqlPool;
  if (!existing) return;
  globalForDb.__tableTheoryMysqlPool = undefined;
  await existing.end();
}

export async function queryRows<T extends RowDataPacket>(
  sql: string,
  params?: Record<string, unknown> | unknown[],
): Promise<T[]> {
  const [rows] = await getPool().query<T[]>(sql, params as never);
  return rows;
}

export async function queryOne<T extends RowDataPacket>(
  sql: string,
  params?: Record<string, unknown> | unknown[],
): Promise<T | null> {
  const rows = await queryRows<T>(sql, params);
  return rows[0] ?? null;
}

export async function execute(
  sql: string,
  params?: Record<string, unknown> | unknown[],
): Promise<ResultSetHeader> {
  const [result] = await getPool().execute<ResultSetHeader>(sql, params as never);
  return result;
}

export type { RowDataPacket, ResultSetHeader };
