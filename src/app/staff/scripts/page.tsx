import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { canManageScripts } from "@/lib/auth/permissions";
import { listDrafts } from "@/lib/scripts/repository";
import { PeopleDenied, PeopleError } from "../people/access";

export default async function Scripts() {
  const account = await requireAccount();
  if (!canManageScripts(account.role)) return <PeopleDenied />;
  if (account.role !== "admin" && !account.organizationId) return <main className="mx-auto max-w-3xl px-6 py-16"><p role="alert">Tài khoản chưa được gắn tổ chức trong AUTH_ACCOUNTS.</p></main>;
  let drafts;
  try { drafts = await listDrafts(account.role === "admin" ? undefined : account.organizationId!); }
  catch { return <main className="mx-auto max-w-3xl px-6 py-16"><PeopleError /></main>; }
  return <main className="mx-auto max-w-3xl px-6 py-16"><Link href="/staff" className="underline">Khu vực người phụ trách</Link><h1 className="my-6 text-3xl font-bold">Kịch bản</h1><div className="flex flex-wrap gap-3"><Link href="/staff/scripts/new" className="rounded bg-emerald-800 px-4 py-3 text-white">Tạo bản nháp bằng AI</Link>{(account.role === "admin" || account.role === "expert") && <Link href="/staff/scripts/review" className="rounded border px-4 py-3">Duyệt nội dung lịch sử</Link>}{account.role === "teacher" && <Link href="/staff/scripts/teacher-review" className="rounded border px-4 py-3">Duyệt hoạt động giáo viên</Link>}</div>{drafts.length ? <ul className="mt-8 space-y-3">{drafts.map((draft) => <li key={draft.id}><Link className="underline" href={`/staff/scripts/${draft.id}`}>{draft.title}</Link><p className="text-sm">Nguồn: {draft.sourceTitles.join(", ")}</p></li>)}</ul> : <p className="mt-8">Chưa có bản nháp.</p>}</main>;
}
