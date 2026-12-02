"use client";
import { useActionState } from "react";
import type { Organization } from "@/lib/organizations/repository";
import { save } from "./actions";
export default function OrganizationForm({ organization }: { organization?: Organization }) {
  const [state, action, pending] = useActionState(save.bind(null, organization?.id ?? null), { error: "" });
  return <form action={action} className="mt-6 flex max-w-xl flex-col gap-4">
    {state.error && <p role="alert" aria-label="Lỗi hồ sơ" className="text-red-800">{state.error}</p>}
    <label className="flex flex-col gap-2">Mã đơn vị<input name="code" required maxLength={40} pattern="[A-Za-z0-9_-]+" defaultValue={organization?.code} className="rounded border bg-white p-3" /></label>
    <p className="text-sm">Mã gồm chữ Latin không dấu, số, dấu gạch ngang hoặc gạch dưới; không phân biệt hoa/thường.</p>
    <label className="flex flex-col gap-2">Tên đơn vị<input name="name" required maxLength={200} defaultValue={organization?.name} className="rounded border bg-white p-3" /></label>
    <label className="flex flex-col gap-2">Loại đơn vị<select name="type" defaultValue={organization?.type ?? "school"} className="rounded border bg-white p-3"><option value="school">Nhà trường</option><option value="education_unit">Đơn vị giáo dục</option></select></label>
    <label className="flex flex-col gap-2">Địa chỉ (tùy chọn)<textarea name="address" maxLength={500} defaultValue={organization?.address} className="rounded border bg-white p-3" /></label>
    <button disabled={pending} className="rounded bg-emerald-800 px-4 py-3 text-white disabled:opacity-50">{pending ? "Đang lưu…" : "Lưu hồ sơ"}</button>
  </form>;
}
