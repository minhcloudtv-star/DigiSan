import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { canManageScripts } from "@/lib/auth/permissions";
import { listOrganizations } from "@/lib/organizations/repository";
import { listSourceDocuments } from "@/lib/scripts/repository";
import { AI_MONTHLY_BUDGET_USD } from "@/lib/ai/usage";
import { PeopleDenied, PeopleError } from "../../people/access";
import { journeys } from "@/lib/journeys/catalog";
import { createDraft, importJourney } from "../actions";

export default async function NewScript({ searchParams }: { searchParams: Promise<{ error?: string; organizationId?: string }> }) {
  const account = await requireAccount();
  if (!canManageScripts(account.role)) return <PeopleDenied />;
  const { error, organizationId: requestedOrganizationId } = await searchParams;
  if (account.role !== "admin" && !account.organizationId) return <main className="mx-auto max-w-3xl px-6 py-16"><p role="alert">Tài khoản chưa được gắn tổ chức trong AUTH_ACCOUNTS.</p></main>;
  let organizations: Awaited<ReturnType<typeof listOrganizations>> = [];
  let sources: Awaited<ReturnType<typeof listSourceDocuments>> = [];
  const organizationId = account.role === "admin" ? requestedOrganizationId : account.organizationId!;
  try {
    organizations = account.role === "admin" ? await listOrganizations() : [];
    if (organizationId) sources = await listSourceDocuments(organizationId);
  }
  catch { return <main className="mx-auto max-w-3xl px-6 py-16"><PeopleError /></main>; }
  return <main className="mx-auto max-w-3xl px-6 py-16"><Link href="/staff/scripts" className="underline">Danh sách kịch bản</Link><h1 className="my-6 text-3xl font-bold">Tạo bản nháp bằng DeepSeek</h1>
    {error && <p role="alert" className="mb-4">{error}</p>}
    <p className="mb-6 text-sm">Tối đa 5 bài, 8.000 ký tự mỗi bài, tổng tối đa 24.000 byte. Ngân sách ứng dụng tối đa ${AI_MONTHLY_BUDGET_USD.toFixed(2)} mỗi tháng; mỗi yêu cầu tối đa 4.000 output token.</p>
    {account.role === "admin" && <form method="get" className="mb-6 flex items-end gap-3"><label className="flex flex-col gap-2">Tổ chức để nạp nguồn<select name="organizationId" required defaultValue={organizationId ?? ""} className="rounded border p-3"><option value="">Chọn tổ chức</option>{organizations.map((org)=><option key={org.id} value={org.id}>{org.name}</option>)}</select></label><button className="rounded border px-4 py-3">Nạp nguồn</button></form>}
    {organizationId && <details className="my-5 rounded border p-4"><summary>Sử dụng hành trình từ thư viện Thành cổ</summary>
      {sources.length?<form action={importJourney} className="grid gap-3 py-4"><input type="hidden" name="organizationId" value={organizationId}/>
      <label>Hành trình <select name="journey">{journeys.map(j=><option key={j.id} value={j.id}>{j.id} · {j.title}</option>)}</select></label>
      <details><summary>Tùy chỉnh khi dùng J10</summary><label>Chủ đề <select name="theme"><option value="people">Con người và hiện vật</option><option value="architecture">Kiến trúc</option><option value="history">Lịch sử năm 1972</option></select></label>
      <label>Thời gian <select name="minutes" defaultValue="60">{[30,60,90].map(n=><option value={n} key={n}>{n} phút</option>)}</select></label><label><input type="checkbox" name="walk" value="short"/>Ưu tiên ít điểm</label></details>
      <label>Tài liệu lịch sử của tổ chức <select name="source">{sources.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
      <button>Tạo hồ sơ chờ duyệt</button></form>:<p>Hãy thêm và gán tài liệu nguồn cho tổ chức trước khi nhập tuyến.</p>}</details>}
    <form action={createDraft} className="flex max-w-2xl flex-col gap-6">
      {account.role === "admin" ? <input type="hidden" name="organizationId" value={organizationId ?? ""} /> : <input type="hidden" name="organizationId" value={account.organizationId!} />}
      {sources.length > 0 && <fieldset className="rounded border p-4"><legend>Nguồn đã lưu trong tổ chức này</legend>{sources.map((source)=><label key={source.id} className="mt-2 flex items-start gap-2"><input type="checkbox" name="sourceDocumentId" value={source.id}/><span>{source.title}<span className="block break-all text-sm text-slate-600">{source.sourceUrl}</span></span></label>)}</fieldset>}
      {Array.from({ length: 5 }, (_, index) => <fieldset key={index} className="flex flex-col gap-3 rounded border p-4"><legend>Bài viết {index + 1}{index === 0 ? " (bắt buộc)" : " (tùy chọn)"}</legend>
        <label className="flex flex-col gap-2">Tiêu đề<input name="articleTitle" maxLength={300} className="rounded border p-3" /></label>
        <label className="flex flex-col gap-2">URL HTTPS nguồn<input name="articleUrl" type="url" placeholder="https://..." className="rounded border p-3" /></label>
        <label className="flex flex-col gap-2">Nội dung bài<textarea name="articleContent" maxLength={8000} rows={6} className="rounded border p-3" /></label>
      </fieldset>)}
      <p className="text-sm">Chỉ dán bài từ nguồn tin chính thống. Nội dung bổ sung ngoài nguồn sẽ được đánh dấu chưa xác minh.</p>
      <button className="rounded bg-emerald-800 px-4 py-3 text-white">Tạo và lưu bản nháp</button>
    </form>
  </main>;
}
