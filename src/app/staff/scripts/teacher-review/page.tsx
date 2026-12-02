import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { listTeacherReviewDrafts, ScriptReviewError } from "@/lib/scripts/review";
import { PeopleDenied, PeopleError } from "../../people/access";

const labels = { expert_approved: "Đã duyệt bước một", pending_teacher_review: "Chờ giáo viên duyệt", fully_approved: "Đã duyệt đủ hai bước" } as const;

export default async function TeacherReviewQueue({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const account = await requireAccount();
  if (account.role !== "teacher") return <PeopleDenied />;
  let drafts;
  try { drafts = await listTeacherReviewDrafts(account); }
  catch (error) {
    if (error instanceof ScriptReviewError) return <main className="mx-auto max-w-3xl px-6 py-16"><p role="alert">{error.message}</p></main>;
    return <main className="mx-auto max-w-4xl px-6 py-16"><PeopleError /></main>;
  }
  const { error } = await searchParams;
  return <main className="mx-auto max-w-4xl px-6 py-16">
    <Link href="/staff/scripts" className="underline">Danh sách kịch bản</Link>
    <h1 className="my-6 text-3xl font-bold">Duyệt hoạt động giáo viên</h1>
    {error && <p role="alert">Không thể thực hiện thao tác. Kiểm tra quyền và trạng thái kịch bản.</p>}
    {drafts.length === 0 ? <p>Không có kịch bản đã qua bước một trong tổ chức của bạn.</p> : <ul className="space-y-4">
      {drafts.map((draft) => <li key={draft.id} className="rounded border p-4">
        <Link className="text-lg font-semibold underline" href={`/staff/scripts/teacher-review/${draft.id}`}>{draft.title}</Link>
        <p className="mt-1 text-sm">{labels[draft.reviewStatus as keyof typeof labels]} · Nguồn: {draft.sourceTitles.join(", ") || "Chưa có"}</p>
      </li>)}
    </ul>}
  </main>;
}
