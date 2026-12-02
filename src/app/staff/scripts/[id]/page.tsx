import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import { canManageScripts } from "@/lib/auth/permissions";
import { findDraft } from "@/lib/scripts/repository";
import { isScriptId } from "@/lib/scripts/repository";
import { PeopleDenied, PeopleError } from "../../people/access";

export default async function ScriptDetail({ params }: { params: Promise<{ id: string }> }) {
  const account = await requireAccount();
  if (!canManageScripts(account.role)) return <PeopleDenied />;
  const { id } = await params;
  if (!isScriptId(id)) notFound();
  let draft;
  try { draft = await findDraft(id, account.role === "admin" ? undefined : account.organizationId ?? "00000000-0000-0000-0000-000000000000"); }
  catch { return <main className="mx-auto max-w-3xl px-6 py-16"><PeopleError /></main>; }
  if (!draft) notFound();
  return <main className="mx-auto max-w-3xl px-6 py-16"><Link href="/staff/scripts" className="underline">Danh sách kịch bản</Link><h1 className="my-6 text-3xl font-bold">{draft.title}</h1>
    <p className="text-sm text-slate-600">Nguồn: {draft.sourceTitles.join("; ")} · Mô hình: {draft.model} · Tạo bởi: {draft.createdBy}</p>
    <h2 className="mt-8 text-xl font-semibold">Tóm tắt</h2><p className="mt-2 whitespace-pre-wrap">{draft.content.synopsis}</p>
    <h2 className="mt-8 text-xl font-semibold">Cốt truyện</h2><p className="mt-2 whitespace-pre-wrap">{draft.content.story}</p>
    <h2 className="mt-8 text-xl font-semibold">Nhiệm vụ</h2><ol className="mt-3 list-decimal space-y-5 pl-6">{draft.content.tasks.map((task,index)=><li key={`${task.title}-${index}`}><h3 className="font-semibold">{task.title}</h3><p>{task.content}</p><p className="mt-1">Câu hỏi: {task.question}</p>{task.hints.length>0&&<p className="mt-1">Gợi ý: {task.hints.join(" · ")}</p>}{task.unverifiedClaims.length>0&&<div className="mt-2 rounded border border-amber-400 bg-amber-50 p-3"><strong>Nội dung bổ sung, chưa xác minh</strong><ul className="list-disc pl-5">{task.unverifiedClaims.map((claim,i)=><li key={i}>{claim}</li>)}</ul></div>}</li>)}</ol>
  </main>;
}
