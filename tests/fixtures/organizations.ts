import { randomUUID } from "node:crypto";
import pg from "pg";
export function organizationCode() { return `T_${randomUUID().replaceAll("-", "").slice(0, 28).toUpperCase()}`; }
export function testDb() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url === process.env.DATABASE_URL || !new URL(url).pathname.endsWith("_test")) throw new Error("DB test phải riêng biệt.");
  return new pg.Pool({ connectionString: url, connectionTimeoutMillis: 3000 });
}
