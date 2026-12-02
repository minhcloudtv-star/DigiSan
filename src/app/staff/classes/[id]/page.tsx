import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { listOrganizations } from "@/lib/organizations/repository";
import { findClass, listTeachers } from "@/lib/people/repository";
import { ClassForm } from "../../people/person-form";
import { PeopleDenied, PeopleError } from "../../people/access";
export default async function ClassDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return <PeopleDenied />;
  const { id } = await params;
  let schoolClass; let organizations; let teachers;
  try {
    schoolClass = await findClass(id);
    if (!schoolClass) notFound();
    organizations = await listOrganizations();
    teachers = await listTeachers(schoolClass.organizationId);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error && typeof error.digest === "string" && error.digest.startsWith("NEXT_HTTP_ERROR_FALLBACK")) throw error;
    return <PeopleError />;
  }
  const { saved } = await searchParams;
  return <main className="mx-auto max-w-3xl px-6 py-16"><Link href={`/staff/classes?organizationId=${schoolClass.organizationId}`} className="underline">Danh sách lớp</Link><h1 className="my-6 text-3xl font-bold">Hồ sơ lớp</h1>{saved && <p role="status">Đã lưu hồ sơ.</p>}<ClassForm organizations={organizations} teachers={teachers} schoolClass={schoolClass} /></main>;
}
