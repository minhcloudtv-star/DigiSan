import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { listOrganizations } from "@/lib/organizations/repository";
import { TeacherForm } from "../../people/person-form";
import { PeopleDenied, PeopleError } from "../../people/access";
export default async function NewTeacher() {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return <PeopleDenied />;
  let organizations;
  try { organizations = await listOrganizations(); } catch { return <PeopleError />; }
  return <main className="mx-auto max-w-3xl px-6 py-16"><Link href="/staff/teachers" className="underline">Giáo viên</Link><h1 className="my-6 text-3xl font-bold">Thêm giáo viên</h1><TeacherForm organizations={organizations} /></main>;
}
