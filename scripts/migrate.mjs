import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";
if (existsSync(".env")) process.loadEnvFile(".env");
const connectionString = process.argv.includes("--test") ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL;
if (!connectionString) throw new Error("Thiếu cấu hình kết nối DB.");
if (process.argv.includes("--test") && (connectionString === process.env.DATABASE_URL || !new URL(connectionString).pathname.endsWith("_test"))) throw new Error("DB test phải riêng biệt và tên kết thúc bằng _test.");
const client = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });
try {
  await client.connect();
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(73003)");
  await client.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY)");
  for (const file of (await readdir(new URL("../db/migrations/", import.meta.url))).filter((name) => name.endsWith(".sql")).sort()) {
    if ((await client.query("SELECT name FROM schema_migrations WHERE name = $1", [file])).rowCount) continue;
    await client.query(await readFile(new URL(`../db/migrations/${file}`, import.meta.url), "utf8"));
    await client.query("INSERT INTO schema_migrations(name) VALUES ($1)", [file]);
    console.log(`Applied ${file}`);
  }
  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  throw error;
} finally { await client.end(); }
