import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { listDocuments } from "@/lib/documents/repository";
import { PeopleDenied, PeopleError } from "../people/access";

export default async function Documents() {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return <PeopleDenied />;
  let documents;
  try { documents = await listDocuments(); } catch { return <main className="mx-auto max-w-3xl px-6 py-16"><PeopleError /></main>; }
  return <main className="mx-auto max-w-3xl px-6 py-16">
    <Link href="/staff" className="underline">Khu vực người phụ trách</Link>
    <h1 className="my-6 text-3xl font-bold">Tài liệu lịch sử</h1>
    <Link href="/staff/documents/new" className="rounded bg-emerald-800 px-4 py-3 text-white">Tải tài liệu</Link>
    {documents.length ? <ul className="mt-8 space-y-3">{documents.map((document) => <li key={document.id}><Link className="text-emerald-900 underline" href={`/staff/documents/${document.id}`}>{document.filename}</Link></li>)}</ul> : <p className="mt-8">Chưa có tài liệu.</p>}
  </main>;
}
