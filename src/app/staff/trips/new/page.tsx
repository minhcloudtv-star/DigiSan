import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { listTripOptions, listTripOrganizations, TripError } from "@/lib/trips/repository";
import { PeopleDenied, PeopleError } from "../../people/access";
import { TripCreateForm } from "../trip-create-form";

export default async function NewTripPage({ searchParams }: { searchParams: Promise<{ organizationId?: string }> }) {
  const account = await requireAccount();
  if (account.role === "expert" || (account.role === "teacher" && !account.organizationId)) return <PeopleDenied />;
  let organizations: Array<{ id: string; name: string }> = [];
  try {
    organizations = account.role === "admin"
      ? await listTripOrganizations(account)
      : [{ id: account.organizationId!, name: "Tổ chức của tôi" }];
  } catch { return <main className="mx-auto max-w-3xl px-6 py-16"><PeopleError /></main>; }
  const { organizationId } = await searchParams;
  const selected = account.role === "admin"
    ? organizations.find((item) => item.id === organizationId) ?? organizations[0]
    : organizations[0];

  let options;
  try { options = selected ? await listTripOptions(selected.id, account) : null; }
  catch (error) { return <main className="mx-auto max-w-3xl px-6 py-16"><p role="alert">{error instanceof TripError ? error.message : "Không tải được dữ liệu tạo chuyến đi."}</p></main>; }

  return <main className="mx-auto max-w-3xl px-6 py-16">
    <Link href="/staff/trips" className="underline">Chuyến đi</Link>
    <h1 className="my-6 text-3xl font-bold">Tạo chuyến đi</h1>
    {account.role === "admin" && organizations.length > 0 && <form className="mb-6 flex flex-wrap items-center gap-3">
      <label htmlFor="organizationId">Tổ chức</label>
      <select id="organizationId" name="organizationId" defaultValue={selected?.id} className="rounded border p-2">
        {organizations.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <button className="underline">Chọn</button>
    </form>}
    {!selected ? <p>Hãy tạo tổ chức trước.</p> : !options ? <PeopleError /> : <TripCreateForm
      organizationId={selected.id}
      organizationName={selected.name}
      classes={options.classes}
      scripts={options.scripts}
    />}
  </main>;
}
