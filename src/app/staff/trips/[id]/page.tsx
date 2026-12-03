import { displayLabel } from "@/lib/legacy-label";
import { DeviceRecovery } from "../device";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import { listTripOptions, getTrip } from "@/lib/trips/repository";
import { PeopleError } from "../../people/access";
import { addTripGroupAction, changeTripStatusAction, removeTripGroupAction, updateTripAction } from "../actions";
import { TripCodePanel } from "../trip-create-form";

const statusLabels = { draft: "Bản nháp", planned: "Đã lên kế hoạch", in_progress: "Đang diễn ra", completed: "Đã hoàn tất", cancelled: "Đã hủy" };

function localDateTimeValue(date: Date | null) {
  if (!date) return "";
  return new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 16);
}

export default async function TripDetailPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const account = await requireAccount();
  if (account.role === "expert") return <main className="mx-auto max-w-3xl px-6 py-16"><p role="alert">Không có quyền truy cập chuyến đi.</p></main>;
  const { id } = await params;
  const { error } = await searchParams;
  let trip;
  try { trip = await getTrip(id, account); }
  catch { return <main className="mx-auto max-w-3xl px-6 py-16"><PeopleError /></main>; }
  if (!trip) notFound();
  const canEdit = account.role === "admin" || (account.role === "teacher" && account.email === trip.createdByEmail && account.organizationId === trip.organizationId);
  let options = null;
  if (canEdit && ["draft", "planned"].includes(trip.status)) {
    try { options = await listTripOptions(trip.organizationId, account); }
    catch { options = null; }
  }
  const activeCode = trip.joinCodes.some((code) => code.revokedAt === null);
  const editable = canEdit && ["draft", "planned"].includes(trip.status);

  return <main className="mx-auto max-w-4xl px-6 py-16">
    <Link href="/staff/trips" className="underline">Chuyến đi</Link>
    <h1 className="my-6 text-3xl font-bold">{displayLabel(trip.name)}</h1>
    <Link className="underline" href={`/staff/trips/${id}/learning`}>Điểm GPS, theo dõi nhóm và báo cáo</Link>
    {error && <p className="mb-5 rounded border border-red-700 p-3" role="alert">{error}</p>}
    <section className="space-y-2 rounded border p-5">
      <p>Trạng thái: <strong>{statusLabels[trip.status]}</strong></p>
      <p>Tổ chức: {trip.organizationName}</p>
      <p>Lớp: {trip.className}</p>
      <p>Người tạo: {trip.createdByEmail}</p>
      <p>Sức chứa tối đa: {trip.maxGroupSize} học sinh mỗi nhóm</p>
      {trip.scheduledAt && <p>Thời gian dự kiến: {new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(trip.scheduledAt)}</p>}
    </section>

    {editable && options && <details className="mt-8 rounded border p-5">
      <summary className="cursor-pointer font-semibold">Sửa chuyến đi</summary>
      <form action={updateTripAction} className="mt-4 space-y-4">
        <input type="hidden" name="tripId" value={trip.id} />
        <label className="block">Tên chuyến đi<input className="mt-1 block w-full rounded border p-2" name="name" maxLength={160} defaultValue={displayLabel(trip.name)} required /></label>
        <label className="block">Lớp<select className="mt-1 block w-full rounded border p-2" name="classId" defaultValue={trip.classId}>{options.classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className="block">Kịch bản đã qua hai bước duyệt
          <select className="mt-1 block w-full rounded border p-2" name="scriptDraftId" required defaultValue={options.scripts.some((item) => item.id === trip.scriptDraftId) ? trip.scriptDraftId : ""}>
            <option value="" disabled>Chọn kịch bản đủ điều kiện</option>{options.scripts.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
          </select>
        </label>
        <label className="block">Thời gian dự kiến (giờ Việt Nam)<input className="mt-1 block w-full rounded border p-2" name="scheduledAt" type="datetime-local" defaultValue={localDateTimeValue(trip.scheduledAt)} /></label>
        <label className="block">Sức chứa tối đa mỗi nhóm<input className="mt-1 block w-full rounded border p-2" name="maxGroupSize" type="number" min={1} max={1000} defaultValue={trip.maxGroupSize} required /></label>
        <button className="rounded border px-4 py-3">Lưu chuyến đi</button>
      </form>
    </details>}

    <section className="mt-8">
      <h2 className="text-2xl font-semibold">Nhóm</h2>
      {trip.groups.length ? <ul className="mt-4 space-y-3">{trip.groups.map((group) => <li key={group.id} className="flex flex-wrap items-center justify-between gap-3 rounded border p-3">
        <span>{displayLabel(group.name)}</span>{canEdit && ["planned","in_progress"].includes(trip.status) && <DeviceRecovery trip={trip.id} group={group.id}/>}
        {editable && canEdit && <form action={removeTripGroupAction}><input type="hidden" name="tripId" value={trip.id} /><input type="hidden" name="groupId" value={group.id} /><button className="underline">Xóa nhóm</button></form>}
      </li>)}</ul> : <p className="mt-3">Chưa có nhóm.</p>}
      {editable && canEdit && <form action={addTripGroupAction} className="mt-5 flex flex-wrap gap-3">
        <input type="hidden" name="tripId" value={trip.id} />
        <label className="sr-only" htmlFor="groupName">Tên nhóm</label>
        <input id="groupName" className="rounded border p-2" name="name" maxLength={120} placeholder="Tên nhóm" required />
        <button className="rounded bg-emerald-800 px-4 py-2 text-white">Thêm nhóm</button>
      </form>}
    </section>

    {canEdit && <TripCodePanel tripId={trip.id} active={activeCode} />}

    {canEdit && <section className="mt-8 flex flex-wrap gap-3">
      {trip.status === "draft" && <form action={changeTripStatusAction}><input type="hidden" name="tripId" value={trip.id} /><input type="hidden" name="status" value="planned" /><button className="rounded border px-4 py-3">Lên kế hoạch</button></form>}
      {trip.status === "planned" && <form action={changeTripStatusAction}><input type="hidden" name="tripId" value={trip.id} /><input type="hidden" name="status" value="in_progress" /><button className="rounded bg-emerald-800 px-4 py-3 text-white">Bắt đầu chuyến đi</button></form>}
      {trip.status === "in_progress" && <form action={changeTripStatusAction}><input type="hidden" name="tripId" value={trip.id} /><input type="hidden" name="status" value="completed" /><button className="rounded border px-4 py-3">Hoàn tất chuyến đi</button></form>}
      {["draft", "planned", "in_progress"].includes(trip.status) && <form action={changeTripStatusAction}><input type="hidden" name="tripId" value={trip.id} /><input type="hidden" name="status" value="cancelled" /><button className="rounded border border-red-700 px-4 py-3 text-red-800">Hủy chuyến đi</button></form>}
    </section>}

    <section className="mt-10 rounded border p-5">
      <h2 className="text-2xl font-semibold">Kịch bản đã ghim</h2>
      <p className="mt-2">{trip.scriptTitle} · revision {trip.scriptHistoryRevision}</p>
      <p className="mt-2">{trip.scriptSnapshot.synopsis}</p>
      <div className="mt-4 space-y-4">{trip.scriptSnapshot.tasks.map((task, index) => <article key={`${trip.id}-task-${index}`} className="rounded bg-slate-50 p-4">
        <h3 className="font-semibold">{index + 1}. {task.title}</h3><p className="mt-2 whitespace-pre-wrap">{task.content}</p><p className="mt-2">Câu hỏi: {task.question}</p>
      </article>)}</div>
      <h3 className="mt-6 font-semibold">Tài liệu nguồn đã ghim</h3>
      <ul className="mt-2 list-inside list-disc">{trip.sourceSnapshot.map((source) => <li key={source.id}>{source.title}{source.url ? ` — ${source.url}` : ""}</li>)}</ul>
    </section>
  </main>;
}
