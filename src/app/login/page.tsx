import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/auth/session";
import { login } from "./actions";
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentAccount()) redirect("/staff");
  const { error } = await searchParams;
  return <main className="mx-auto max-w-lg px-6 py-16">
    <Link href="/" className="text-emerald-800 underline">AI HERITAGE</Link>
    <h1 className="my-6 text-3xl font-bold">Đăng nhập người phụ trách</h1>
    {error && <p role="alert" aria-label="Lỗi đăng nhập" className="mb-4 text-red-800">{error === "config" ? "Đăng nhập tạm thời chưa sẵn sàng. Vui lòng liên hệ người vận hành." : "Email hoặc mật khẩu không hợp lệ."}</p>}
    <form action={login} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">Email<input className="rounded border bg-white p-3" name="email" type="email" autoComplete="username" required maxLength={254} /></label>
      <label className="flex flex-col gap-2">Mật khẩu<input className="rounded border bg-white p-3" name="password" type="password" autoComplete="current-password" required maxLength={1024} /></label>
      <button className="rounded bg-emerald-800 px-4 py-3 font-semibold text-white">Đăng nhập</button>
    </form>
  </main>;
}
