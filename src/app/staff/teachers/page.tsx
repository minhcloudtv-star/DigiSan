import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { listOrganizations } from "@/lib/organizations/repository";
import { listTeachers } from "@/lib/people/repository";
import { PeopleDenied, PeopleError } from "../people/access";
async function load(organizationId?: string) {
  try {
    const organizations = await listOrganizations();
    const selected = organizations.find((item) => item.id === organizationId) ?? organizations[0];
    return { organizations, selected, teachers: selected ? await listTeachers(selected.id) : [], failed: false };
  } catch { return { organizations: [], selected: undefined, teachers: [], failed: true }; }
}
export default async function Teachers({ searchParams }: { searchParams: Promise<{ organizationId?: string }> }) {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return <PeopleDenied />;
  const { organizationId } = await searchParams;
  const data = await load(organizationId);
  if (data.failed) return <main className="mx-auto max-w-3xl px-6 py-16"><PeopleError /></main>;
  return <main className="mx-auto max-w-3xl px-6 py-16">
    <Link href="/staff" className="underline">Khu vực người phụ trách</Link><h1 className="my-6 text-3xl font-bold">Giáo viên</h1>
    <Link href="/staff/teachers/new" className="underline">Thêm giáo viên</Link>
    {!data.organizations.length ? <p className="mt-6">Hãy tạo tổ chức trước.</p> : <>
      <form className="my-6"><label>Tổ chức <select name="organizationId" defaultValue={data.selected?.id} className="rounded border p-2">{data.organizations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><button className="ml-2 underline">Lọc</button></form>
      {data.teachers.length ? <ul className="space-y-3">{data.teachers.map((teacher) => <li key={teacher.id}><Link className="underline" href={`/staff/teachers/${teacher.id}`}>{teacher.name}</Link> — {teacher.email ?? "Chưa có email"}</li>)}</ul> : <p>Chưa có giáo viên trong tổ chức này.</p>}
    </>}
  </main>;
}
