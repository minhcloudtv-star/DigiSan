import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { listOrganizations } from "@/lib/organizations/repository";
import { findTeacher } from "@/lib/people/repository";
import { TeacherForm } from "../../people/person-form";
import { PeopleDenied, PeopleError } from "../../people/access";
export default async function TeacherDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return <PeopleDenied />;
  const { id } = await params;
  let teacher;
  let organizations;
  try { teacher = await findTeacher(id); organizations = await listOrganizations(); } catch { return <PeopleError />; }
  if (!teacher) notFound();
  const { saved } = await searchParams;
  return <main className="mx-auto max-w-3xl px-6 py-16"><Link href={`/staff/teachers?organizationId=${teacher.organizationId}`} className="underline">Danh sách giáo viên</Link><h1 className="my-6 text-3xl font-bold">Hồ sơ giáo viên</h1>{saved && <p role="status">Đã lưu hồ sơ.</p>}<TeacherForm organizations={organizations} teacher={teacher} /></main>;
}
