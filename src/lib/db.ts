import { Pool } from "pg";
const state = globalThis as typeof globalThis & { heritageDb?: Pool };
export function getDb() {
  if (!process.env.DATABASE_URL) throw new Error("Thiếu DATABASE_URL.");
  return state.heritageDb ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 3000 });
}
