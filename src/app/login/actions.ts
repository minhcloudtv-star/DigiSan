"use server";
import { redirect } from "next/navigation";
import { authenticate } from "@/lib/auth/accounts";
import { beginSession } from "@/lib/auth/session";
export async function login(form: FormData) {
  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password || email.length > 254 || password.length > 1024) redirect("/login?error=invalid");
  let account;
  try { account = await authenticate(email, password); }
  catch { redirect("/login?error=config"); }
  if (!account) redirect("/login?error=invalid");
  await beginSession(account.email);
  redirect("/staff");
}
