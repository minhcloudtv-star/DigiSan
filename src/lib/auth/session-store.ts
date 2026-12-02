import { createHash, randomBytes } from "node:crypto";
import type { Account } from "./accounts";
export const SESSION_SECONDS = 8 * 60 * 60;
type Session = { email: string; expiresAt: number };
const globalStore = globalThis as typeof globalThis & { heritageSessions?: Map<string, Session> };
const sessions = globalStore.heritageSessions ??= new Map<string, Session>();
const key = (token: string) => createHash("sha256").update(token).digest("hex");
export function createSession(account: Pick<Account, "email">, now = Date.now()) {
  for (const [id, session] of sessions) if (session.expiresAt <= now) sessions.delete(id);
  const token = randomBytes(32).toString("hex");
  sessions.set(key(token), { email: account.email, expiresAt: now + SESSION_SECONDS * 1000 });
  return token;
}
export function readSession(token: string, now = Date.now()) {
  if (!/^[a-f0-9]{64}$/.test(token)) return null;
  const id = key(token);
  const session = sessions.get(id);
  if (!session || session.expiresAt <= now) { sessions.delete(id); return null; }
  return session;
}
export function revokeSession(token: string) { sessions.delete(key(token)); }
