"use server";
import { redirect } from "next/navigation";
import { authenticate } from "@/lib/auth/accounts";
import { beginSession } from "@/lib/auth/session";
export async function login(_previous: { error: string }, form: FormData): Promise<{ error: string }> {
  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password || email.length > 254 || password.length > 1024) return { error: "Email hoặc mật khẩu không hợp lệ." };
  let account;
  try { account = await authenticate(email, password); }
  catch { return { error: "Đăng nhập tạm thời chưa sẵn sàng. Vui lòng liên hệ người vận hành." }; }
  if (!account) return { error: "Email hoặc mật khẩu không hợp lệ." };
  await beginSession(account.email);
  redirect("/staff");
}
