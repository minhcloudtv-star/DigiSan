import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import { getTeacherReviewBundle, ScriptReviewError } from "@/lib/scripts/review";
import { isScriptId } from "@/lib/scripts/repository";
import { PeopleDenied, PeopleError } from "../../../people/access";
import { decideTeacherReview } from "../../review/actions";

export default async function TeacherReviewDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  const account = await requireAccount();
  if (account.role !== "teacher") return <PeopleDenied />;
  const { id } = await params;
  if (!isScriptId(id)) notFound();
  let bundle;
  try { bundle = await getTeacherReviewBundle(id, account); }
  catch (error) {
    if (error instanceof ScriptReviewError) return <main className="mx-auto max-w-3xl px-6 py-16"><p role="alert">{error.message}</p></main>;
    return <main className="mx-auto max-w-4xl px-6 py-16"><PeopleError /></main>;
  }
  if (!bundle) notFound();
  const query = await searchParams;
  const teacherEvents = bundle.events.filter((event) => event.stage === "teacher");
  return <main className="mx-auto max-w-4xl px-6 py-16">
    <Link href="/staff/scripts/teacher-review" className="underline">Hàng chờ duyệt hoạt động</Link>
    <h1 className="my-6 text-3xl font-bold">{bundle.draft.title}</h1>
    <p>Trạng thái: {bundle.draft.reviewStatus === "fully_approved" ? "Đã duyệt đủ hai bước" : "Đã duyệt nội dung lịch sử"} · Phiên bản lịch sử {bundle.draft.historyRevision}</p>
    {query.error && <p role="alert">{query.error === "failed" ? "Không thể lưu thao tác duyệt." : query.error}</p>}
    {query.saved && <p role="status">Đã lưu chỉnh sửa hoạt động và kết quả duyệt bước hai.</p>}

    <h2 className="mt-8 text-xl font-semibold">Nội dung đã được chuyên gia duyệt (chỉ đọc)</h2>
    <h3 className="mt-4 font-semibold">Tóm tắt</h3><p className="whitespace-pre-wrap">{bundle.draft.content.synopsis}</p>
    <h3 className="mt-4 font-semibold">Cốt truyện</h3><p className="whitespace-pre-wrap">{bundle.draft.content.story}</p>
    <h2 className="mt-8 text-xl font-semibold">Tài liệu nguồn (chỉ đọc)</h2>
    {bundle.sources.map((source) => <article className="mt-3 rounded border p-4" key={source.id}>
      <h3 className="font-semibold">{source.title}</h3><a className="break-all underline" href={source.url} rel="noreferrer">{source.url}</a>
      <p className="mt-2 whitespace-pre-wrap">{source.content}</p>
    </article>)}

    <form action={decideTeacherReview} className="mt-8 space-y-6">
      <input type="hidden" name="draftId" value={bundle.draft.id}/>
      <input type="hidden" name="historyHash" value={bundle.historyHash}/>
      <input type="hidden" name="activityHash" value={bundle.activityHash}/>
      <input type="hidden" name="historyRevision" value={bundle.draft.historyRevision}/>
      <h2 className="text-xl font-semibold">Hoạt động giáo viên được phép chỉnh sửa</h2>
      {bundle.draft.content.tasks.map((task, index) => <fieldset key={index} className="space-y-3 rounded border p-4">
        <legend className="px-2 font-semibold">Hoạt động {index + 1}</legend>
        <label className="flex flex-col gap-2">Tiêu đề<input required maxLength={200} name="activityTitle" defaultValue={task.title} className="rounded border p-3"/></label>
        <label className="flex flex-col gap-2">Nội dung<textarea required maxLength={3000} rows={5} name="activityContent" defaultValue={task.content} className="rounded border p-3"/></label>
        <label className="flex flex-col gap-2">Câu hỏi<textarea required maxLength={1000} rows={3} name="activityQuestion" defaultValue={task.question} className="rounded border p-3"/></label>
        <label className="flex flex-col gap-2">Gợi ý (mỗi dòng một gợi ý, tối đa 5)<textarea maxLength={2504} rows={3} name="activityHints" defaultValue={task.hints.join("\n")} className="rounded border p-3"/></label>
        <p className="text-sm text-slate-600">Nguồn gắn với hoạt động: {task.sourceIds.join(", ") || "Không có"}. Tuyên bố chưa xác minh: {task.unverifiedClaims.join("; ") || "Không có"}.</p>
      </fieldset>)}
      <button className="rounded bg-emerald-800 px-4 py-3 text-white">Lưu hoạt động và duyệt bước hai</button>
    </form>

    <section className="mt-10"><h2 className="text-xl font-semibold">Lịch sử duyệt giáo viên</h2>
      {teacherEvents.length === 0 ? <p className="mt-2">Chưa có kết quả duyệt bước hai.</p> : <ol className="mt-3 space-y-3">{teacherEvents.map((event) => <li key={event.id} className="rounded border p-3">
        <p className="font-semibold">Đã duyệt hoạt động · {event.reviewerName} ({event.reviewerEmail})</p>
        <p className="text-sm">Phiên bản lịch sử {event.historyRevision} · {event.createdAt.toLocaleString("vi-VN")}</p>
      </li>)}</ol>}
    </section>
  </main>;
}
