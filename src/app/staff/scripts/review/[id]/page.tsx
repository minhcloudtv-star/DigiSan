import { displayLabel } from "@/lib/legacy-label";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import { getReviewBundle, expertCandidates, ScriptReviewError } from "@/lib/scripts/review";
import { isScriptId } from "@/lib/scripts/repository";
import { PeopleDenied, PeopleError } from "../../../people/access";
import { assignExpert, decideExpertReview } from "../actions";

const labels = { awaiting_assignment: "Chờ phân công", pending_expert_review: "Chờ chuyên gia duyệt", expert_approved: "Đã duyệt lịch sử", changes_requested: "Yêu cầu sửa", rejected: "Từ chối", pending_teacher_review: "Chờ giáo viên duyệt", fully_approved: "Đã duyệt đủ hai bước" } as const;
const outcomeLabels = { approved: "Đã duyệt", changes_requested: "Yêu cầu sửa", rejected: "Từ chối" } as const;

export default async function ScriptReviewDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; assigned?: string; saved?: string }> }) {
  const account = await requireAccount();
  if (account.role !== "admin" && account.role !== "expert") return <PeopleDenied />;
  const { id } = await params;
  if (!isScriptId(id)) notFound();
  let bundle;
  try { bundle = await getReviewBundle(id, account); }
  catch (error) {
    if (error instanceof ScriptReviewError) return <PeopleDenied />;
    return <main className="mx-auto max-w-4xl px-6 py-16"><PeopleError /></main>;
  }
  if (!bundle) notFound();
  const query = await searchParams;
  const candidates = account.role === "admin" ? expertCandidates(bundle.draft.organizationId) : [];
  const canDecide = account.role === "expert" && bundle.draft.reviewStatus === "pending_expert_review" && bundle.draft.assignedReviewerEmail === account.email;
  return <main className="mx-auto max-w-4xl px-6 py-16">
    <Link href="/staff/scripts/review" className="underline">Hàng chờ duyệt</Link>
    <h1 className="my-6 text-3xl font-bold">{bundle.draft.title}</h1>
    <p>Trạng thái: {labels[bundle.draft.reviewStatus]} · Phiên bản lịch sử {bundle.draft.historyRevision}</p>
    {query.error && <p role="alert">{query.error === "failed" ? "Không thể lưu thao tác duyệt." : query.error}</p>}
    {query.assigned && <p role="status">Đã phân công chuyên gia.</p>}
    {query.saved && <p role="status">Đã lưu kết quả duyệt.</p>}

    <h2 className="mt-8 text-xl font-semibold">Nguồn tài liệu</h2>
    {bundle.sources.length ? <ul className="mt-3 space-y-4">{bundle.sources.map((source) => <li key={source.id} className="rounded border p-4">
      <h3 className="font-semibold">{source.title}</h3><a className="break-all underline" href={source.url} rel="noreferrer">{source.url}</a>
      <p className="mt-2 whitespace-pre-wrap">{source.content}</p>
    </li>)}</ul> : <p className="mt-2">Không tìm thấy tài liệu nguồn.</p>}

    <h2 className="mt-8 text-xl font-semibold">Bản nháp</h2>
    <h3 className="mt-4 font-semibold">Tóm tắt</h3><p className="mt-1 whitespace-pre-wrap">{bundle.draft.content.synopsis}</p>
    <h3 className="mt-4 font-semibold">Cốt truyện</h3><p className="mt-1 whitespace-pre-wrap">{bundle.draft.content.story}</p>
    <h3 className="mt-4 font-semibold">Nhiệm vụ</h3>
    <ol className="mt-2 list-decimal space-y-5 pl-6">{bundle.draft.content.tasks.map((task, index) => <li key={`${task.title}-${index}`}>
      <h4 className="font-semibold">{task.title}</h4><p>{task.content}</p><p className="mt-1">Câu hỏi: {task.question}</p>
      {task.hints.length > 0 && <p className="mt-1">Gợi ý: {task.hints.join(" · ")}</p>}
      {task.unverifiedClaims.length > 0 && <p className="mt-1 text-amber-800">Chưa xác minh: {task.unverifiedClaims.join("; ")}</p>}
    </li>)}</ol>

    {account.role === "admin" && <section className="mt-8 rounded border p-4">
      <h2 className="text-xl font-semibold">Phân công chuyên gia</h2>
      {candidates.length === 0 ? <p className="mt-2">Chưa có tài khoản chuyên gia trong tổ chức này.</p> : <form action={assignExpert} className="mt-3 flex flex-wrap items-end gap-3">
        <input type="hidden" name="draftId" value={bundle.draft.id}/>
        <label className="flex flex-col gap-2">Chuyên gia<select required name="reviewerEmail" defaultValue={bundle.draft.assignedReviewerEmail ?? ""} className="rounded border p-3">
          <option value="">Chọn chuyên gia</option>{candidates.map((candidate) => <option value={candidate.email} key={candidate.email}>{candidate.name} ({candidate.email})</option>)}
        </select></label>
        <button className="rounded bg-emerald-800 px-4 py-3 text-white">Giao duyệt</button>
      </form>}
      <p className="mt-2 text-sm">Chỉ chuyên gia thuộc cùng tổ chức mới được giao. Gửi duyệt lại cần có thay đổi lịch sử so với lần duyệt gần nhất.</p>
    </section>}

    {canDecide && <form action={decideExpertReview} className="mt-8 rounded border p-4">
      <h2 className="text-xl font-semibold">Kết quả duyệt</h2>
      <input type="hidden" name="draftId" value={bundle.draft.id}/>
      <input type="hidden" name="historyHash" value={bundle.historyHash}/>
      <input type="hidden" name="historyRevision" value={bundle.draft.historyRevision}/>
      <label className="mt-3 flex flex-col gap-2">Nhận xét (bắt buộc nếu yêu cầu sửa hoặc từ chối)<textarea name="comment" maxLength={4000} rows={4} className="rounded border p-3" /></label>
      <div className="mt-4 flex flex-wrap gap-3">
        <button name="outcome" value="approved" className="rounded bg-emerald-800 px-4 py-3 text-white">Duyệt</button>
        <button name="outcome" value="changes_requested" className="rounded border px-4 py-3">Yêu cầu sửa</button>
        <button name="outcome" value="rejected" className="rounded border border-red-700 px-4 py-3 text-red-800">Từ chối</button>
      </div>
    </form>}

    <section className="mt-10"><h2 className="text-xl font-semibold">Lịch sử duyệt</h2>
      {bundle.events.length === 0 ? <p className="mt-2">Chưa có kết quả duyệt.</p> : <ol className="mt-3 space-y-3">{bundle.events.map((event) => <li key={event.id} className="rounded border p-3">
        <p className="font-semibold">{outcomeLabels[event.outcome]} · {event.reviewerName} ({event.reviewerEmail})</p>
        <p className="text-sm">Phiên bản lịch sử {event.historyRevision} · {event.createdAt.toLocaleString("vi-VN")}</p>
        {event.comment && <p className="mt-2 whitespace-pre-wrap">{displayLabel(event.comment)}</p>}
      </li>)}</ol>}
    </section>
    <p className="mt-8 text-sm text-slate-600">Duyệt chuyên gia là bước một; kịch bản chưa thể dùng cho chuyến đi trước khi có duyệt hoạt động của giáo viên.</p>
  </main>;
}
