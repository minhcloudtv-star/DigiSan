import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { listReviewDrafts, ScriptReviewError } from "@/lib/scripts/review";
import { PeopleDenied, PeopleError } from "../../people/access";

const labels = {
  awaiting_assignment: "Chờ phân công",
  pending_expert_review: "Chờ chuyên gia duyệt",
  expert_approved: "Đã duyệt lịch sử",
  changes_requested: "Yêu cầu sửa",
  rejected: "Từ chối",
  pending_teacher_review: "Chờ giáo viên duyệt",
  fully_approved: "Đã duyệt đủ hai bước",
} as const;

export default async function ScriptReviewQueue({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const account = await requireAccount();
  if (account.role !== "admin" && account.role !== "expert") return <PeopleDenied />;
  let drafts;
  try { drafts = await listReviewDrafts(account); }
  catch (error) {
    if (error instanceof ScriptReviewError) return <PeopleDenied />;
    return <main className="mx-auto max-w-4xl px-6 py-16"><PeopleError /></main>;
  }
  const { error } = await searchParams;
  return <main className="mx-auto max-w-4xl px-6 py-16">
    <Link href="/staff/scripts" className="underline">Danh sách kịch bản</Link>
    <h1 className="my-6 text-3xl font-bold">Duyệt nội dung lịch sử</h1>
    {error && <p role="alert">Không thể thực hiện yêu cầu duyệt. Kiểm tra quyền và trạng thái kịch bản.</p>}
    {drafts.length === 0 ? <p>Không có kịch bản trong hàng chờ.</p> : <ul className="space-y-5">
      {drafts.map((draft) => <li key={draft.id} className="rounded border p-4">
        <Link className="text-lg font-semibold underline" href={`/staff/scripts/review/${draft.id}`}>{draft.title}</Link>
        <p className="mt-1 text-sm">Trạng thái: {labels[draft.reviewStatus]} · Nguồn: {draft.sourceTitles.join(", ") || "Chưa có"}</p>
        {account.role === "admin" && <>
          <p className="mt-1 text-sm">Chuyên gia: {draft.assignedReviewerName ?? "Chưa phân công"}</p>
          <Link href={`/staff/scripts/review/${draft.id}`} className="mt-2 inline-block underline">Mở để phân công/xem lịch sử</Link>
        </>}
      </li>)}
    </ul>}
  </main>;
}
