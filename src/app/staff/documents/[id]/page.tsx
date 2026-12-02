import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { findDocument } from "@/lib/documents/repository";
import { isDocumentId } from "@/lib/documents/validation";
import { PeopleDenied, PeopleError } from "../../people/access";

export default async function DocumentDetail({ params }: { params: Promise<{ id: string }> }) {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return <PeopleDenied />;
  const { id } = await params;
  if (!isDocumentId(id)) notFound();
  let document;
  try { document = await findDocument(id); } catch { return <main className="mx-auto max-w-3xl px-6 py-16"><PeopleError /></main>; }
  if (!document) notFound();
  return <main className="mx-auto max-w-3xl px-6 py-16">
    <Link href="/staff/documents" className="underline">Danh sách tài liệu</Link>
    <h1 className="my-6 break-words text-3xl font-bold">{document.filename}</h1>
    <p className="text-sm text-slate-600">Tải bởi {document.uploadedBy}</p>
    <pre aria-label="Nội dung tài liệu" className="mt-6 overflow-auto whitespace-pre-wrap rounded border bg-white p-4 font-sans">{document.content}</pre>
  </main>;
}
