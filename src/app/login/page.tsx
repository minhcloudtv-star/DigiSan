import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth/session";
import LoginForm from "./login-form";
export default async function Login() {
  if (await currentAccount()) redirect("/staff");
  return <main className="mx-auto max-w-lg px-6 py-16">
    <Link href="/" className="text-emerald-800 underline">AI HERITAGE</Link>
    <h1 className="my-6 text-3xl font-bold">Đăng nhập người phụ trách</h1>
    <LoginForm />
  </main>;
}
