import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { findDocument } from "@/lib/documents/repository";
import { isDocumentId } from "@/lib/documents/validation";
import { PeopleDenied, PeopleError } from "../../people/access";
import { listOrganizations } from "@/lib/organizations/repository";
import { assignLegacySource } from "../actions";

export default async function DocumentDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; assigned?: string }> }) {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return <PeopleDenied />;
  const { id } = await params;
  if (!isDocumentId(id)) notFound();
  let document;
  try { document = await findDocument(id); } catch { return <main className="mx-auto max-w-3xl px-6 py-16"><PeopleError /></main>; }
  if (!document) notFound();
  const query = await searchParams;
  let organizations: Awaited<ReturnType<typeof listOrganizations>> = [];
  if (!document.organizationId) {
    try { organizations = await listOrganizations(); } catch { return <main className="mx-auto max-w-3xl px-6 py-16"><PeopleError /></main>; }
  }
  return <main className="mx-auto max-w-3xl px-6 py-16">
    <Link href="/staff/documents" className="underline">Danh sách tài liệu</Link>
    <h1 className="my-6 break-words text-3xl font-bold">{document.filename}</h1>
    <p className="text-sm text-slate-600">Tải bởi {document.uploadedBy}</p>
    {document.sourceUrl && <p className="mt-2 break-all">Nguồn: <a className="underline" href={document.sourceUrl} rel="noreferrer">{document.sourceUrl}</a></p>}
    {!document.organizationId && <section className="my-6 rounded border p-4"><h2 className="font-semibold">Gán tài liệu cũ vào tổ chức</h2><p className="my-2 text-sm">Tài liệu M5 chưa thuộc tổ chức nên chưa thể dùng làm nguồn kịch bản.</p>{query.error && <p role="alert">Không thể gán. Kiểm tra thông tin rồi thử lại.</p>}{query.assigned && <p role="status">Đã gán tổ chức.</p>}<form action={assignLegacySource} className="mt-3 flex flex-col gap-3"><input type="hidden" name="documentId" value={document.id}/><label>Tiêu đề<input required maxLength={300} name="title" defaultValue={document.filename} className="ml-2 rounded border p-2"/></label><label>URL bài viết<input required type="url" name="sourceUrl" className="ml-2 rounded border p-2"/></label><label>Tổ chức<select required name="organizationId" className="ml-2 rounded border p-2">{organizations.map((org)=><option key={org.id} value={org.id}>{org.name}</option>)}</select></label><button className="w-fit rounded bg-emerald-800 px-4 py-2 text-white">Gán tổ chức</button></form></section>}
    <pre aria-label="Nội dung tài liệu" className="mt-6 overflow-auto whitespace-pre-wrap rounded border bg-white p-4 font-sans">{document.content}</pre>
  </main>;
}
