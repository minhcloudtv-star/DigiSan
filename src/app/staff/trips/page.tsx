import { displayLabel } from "@/lib/legacy-label";
import Link from "next/link";
import { requireAccount } from "@/lib/auth/session";
import { listTrips, TripError } from "@/lib/trips/repository";
import { PeopleDenied, PeopleError } from "../people/access";

const statusLabels = { draft: "Bản nháp", planned: "Đã lên kế hoạch", in_progress: "Đang diễn ra", completed: "Đã hoàn tất", cancelled: "Đã hủy" };

export default async function TripsPage() {
  const account = await requireAccount();
  if (account.role === "expert" || (account.role === "teacher" && !account.organizationId)) return <PeopleDenied />;
  let trips;
  try { trips = await listTrips(account); }
  catch (error) { return <main className="mx-auto max-w-3xl px-6 py-16">{error instanceof TripError ? <p role="alert">{error.message}</p> : <PeopleError />}</main>; }

  return <main className="mx-auto max-w-4xl px-6 py-16">
    <Link href="/staff" className="underline">Khu vực người phụ trách</Link>
    <div className="my-6 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl font-bold">Chuyến đi</h1>
      <Link className="rounded bg-emerald-800 px-4 py-3 text-white" href="/staff/trips/new">Tạo chuyến đi</Link>
    </div>
    {trips.length ? <ul className="space-y-4">{trips.map((trip) => <li key={trip.id} className="rounded border p-4">
      <Link className="text-lg font-semibold underline" href={`/staff/trips/${trip.id}`}>{displayLabel(trip.name)}</Link>
      <p>{trip.className} · {trip.organizationName} · {statusLabels[trip.status]}</p>
      {trip.scheduledAt && <p>Thời gian: {new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(trip.scheduledAt)}</p>}
      {account.role === "admin" && <p className="text-sm">Tạo bởi {trip.createdByEmail}</p>}
    </li>)}</ul> : <p>Chưa có chuyến đi.</p>}
  </main>;
}
