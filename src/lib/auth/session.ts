import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAccounts } from "./accounts";
import { createSession, readSession, revokeSession, SESSION_SECONDS } from "./session-store";
export const COOKIE_NAME = "heritage_session";
export async function currentAccount() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  const session = token ? readSession(token) : null;
  const account = session ? getAccounts().find((a) => a.email === session.email) : null;
  return account ? { email: account.email, name: account.name, role: account.role, organizationId: account.organizationId, teacherId: account.teacherId } : null;
}
export async function requireAccount() {
  const account = await currentAccount();
  if (!account) redirect("/login");
  return account;
}
export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (token) revokeSession(token);
  jar.delete(COOKIE_NAME);
}
export async function beginSession(email: string) {
  await endSession();
  (await cookies()).set(COOKIE_NAME, createSession({ email }), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: SESSION_SECONDS,
  });
}
