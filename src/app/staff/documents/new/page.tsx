import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { PeopleDenied } from "../../people/access";
import { uploadDocument } from "../actions";

export default async function NewDocument({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return <PeopleDenied />;
  const { error } = await searchParams;
  return <main className="mx-auto max-w-3xl px-6 py-16">
    <Link href="/staff/documents" className="underline">Danh sách tài liệu</Link>
    <h1 className="my-6 text-3xl font-bold">Tải tài liệu lịch sử</h1>
    {error === "invalid" && <p role="alert">Chọn tệp .txt UTF-8 không rỗng, tối đa 1 MB.</p>}
    <form action={uploadDocument} className="mt-6 flex max-w-xl flex-col gap-4">
      <label className="flex flex-col gap-2">Tệp văn bản (.txt)<input type="file" name="document" accept=".txt,text/plain" required /></label>
      <p className="text-sm">Tối đa 1 MB. Nội dung cần là văn bản UTF-8.</p>
      <button className="rounded bg-emerald-800 px-4 py-3 text-white">Tải lên</button>
    </form>
  </main>;
}
