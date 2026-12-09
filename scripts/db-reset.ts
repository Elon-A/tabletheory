/**
 * Full database reset: drop + recreate `tablet`, then setup + migrate.
 * Run: npm run db:reset
 */
import mysql from "mysql2/promise";
import { spawn } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadEnv() {
  const envPath = resolve(root, ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadEnv();

function runNpm(script: string) {
  return new Promise<void>((resolvePromise, reject) => {
    const child = spawn("npm", ["run", script], {
      cwd: root,
      stdio: "inherit",
      shell: true,
      env: process.env,
    });
    child.on("exit", (code) => {
      if (code === 0) resolvePromise();
      else reject(new Error(`npm run ${script} failed with code ${code}`));
    });
  });
}

async function main() {
  const host = process.env.DB_HOST ?? "127.0.0.1";
  const port = Number(process.env.DB_PORT ?? 3306);
  const user = process.env.DB_USER ?? "root";
  const password = process.env.DB_PASSWORD ?? "";
  const dbName = process.env.DB_NAME ?? "tablet";

  const conn = await mysql.createConnection({ host, port, user, password, multipleStatements: true });
  await conn.query(`DROP DATABASE IF EXISTS \`${dbName}\``);
  await conn.query(
    `CREATE DATABASE \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await conn.end();
  console.log(`OK: dropped and recreated database \`${dbName}\``);

  await runNpm("db:setup");
  await runNpm("db:migrate");
  console.log("Reset complete. Admin: admin@tabletheory.com / admin123");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
