import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { listOrganizations } from "@/lib/organizations/repository";
import { listTeachers } from "@/lib/people/repository";
import { ClassForm } from "../../people/person-form";
import { PeopleDenied, PeopleError } from "../../people/access";
export default async function NewClass({ searchParams }: { searchParams: Promise<{ organizationId?: string }> }) {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return <PeopleDenied />;
  let organizations; let teachers;
  try {
    organizations = await listOrganizations();
    const { organizationId } = await searchParams;
    const organization = organizations.find((item) => item.id === organizationId) ?? organizations[0];
    teachers = organization ? await listTeachers(organization.id) : [];
  } catch { return <PeopleError />; }
  return <main className="mx-auto max-w-3xl px-6 py-16"><Link href="/staff/classes" className="underline">Lớp</Link><h1 className="my-6 text-3xl font-bold">Thêm lớp</h1><ClassForm organizations={organizations} teachers={teachers} /></main>;
}
