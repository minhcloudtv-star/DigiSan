"use client";
import { useActionState, useSyncExternalStore } from "react";
import { login } from "./actions";
const subscribe = () => () => {};
export default function LoginForm() {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [state, action, pending] = useActionState(login, { error: "" });
  return <form action={action} className="flex flex-col gap-4">
    {state.error && <p role="alert" aria-label="Lỗi đăng nhập" className="text-red-800">{state.error}</p>}
    <label className="flex flex-col gap-2">Email<input disabled={!ready} className="rounded border bg-white p-3" name="email" type="email" autoComplete="username" required maxLength={254} /></label>
    <label className="flex flex-col gap-2">Mật khẩu<input disabled={!ready} className="rounded border bg-white p-3" name="password" type="password" autoComplete="current-password" required maxLength={1024} /></label>
    <button disabled={!ready || pending} className="rounded bg-emerald-800 px-4 py-3 font-semibold text-white disabled:opacity-50">Đăng nhập</button>
  </form>;
}
