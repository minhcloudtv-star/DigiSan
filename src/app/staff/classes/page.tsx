import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { listOrganizations } from "@/lib/organizations/repository";
import { listClasses } from "@/lib/people/repository";
import { PeopleDenied, PeopleError } from "../people/access";
async function load(organizationId?: string) {
  try {
    const organizations = await listOrganizations();
    const selected = organizations.find((item) => item.id === organizationId) ?? organizations[0];
    return { organizations, selected, classes: selected ? await listClasses(selected.id) : [], failed: false };
  } catch { return { organizations: [], selected: undefined, classes: [], failed: true }; }
}
export default async function Classes({ searchParams }: { searchParams: Promise<{ organizationId?: string }> }) {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return <PeopleDenied />;
  const { organizationId } = await searchParams;
  const data = await load(organizationId);
  if (data.failed) return <main className="mx-auto max-w-3xl px-6 py-16"><PeopleError /></main>;
  return <main className="mx-auto max-w-3xl px-6 py-16">
    <Link href="/staff" className="underline">Khu vực người phụ trách</Link><h1 className="my-6 text-3xl font-bold">Lớp</h1>
    <Link href="/staff/classes/new" className="underline">Thêm lớp</Link>
    {!data.organizations.length ? <p className="mt-6">Hãy tạo tổ chức trước.</p> : <>
      <form className="my-6"><label>Tổ chức <select name="organizationId" defaultValue={data.selected?.id} className="rounded border p-2">{data.organizations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><button className="ml-2 underline">Lọc</button></form>
      {data.classes.length ? <ul className="space-y-3">{data.classes.map((item) => <li key={item.id}><Link className="underline" href={`/staff/classes/${item.id}`}>{item.name}</Link> — {item.teacherName ?? "Chưa phân công"}</li>)}</ul> : <p>Chưa có lớp trong tổ chức này.</p>}
    </>}
  </main>;
}
