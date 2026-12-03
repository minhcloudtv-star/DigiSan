"use client";

import Image from "next/image";
import { useActionState } from "react";
import { createTripAction, rotateTripJoinCodeAction } from "./actions";

type Option = { id: string; name: string };
type ScriptOption = { id: string; title: string };

export function TripCreateForm({
  organizationId,
  organizationName,
  classes,
  scripts,
}: {
  organizationId: string;
  organizationName: string;
  classes: Option[];
  scripts: ScriptOption[];
}) {
  const [state, action, pending] = useActionState(createTripAction, {});
  if (state.tripId && state.joinCode) return <section className="mt-8 rounded border border-emerald-700 p-5">
    <h2 className="text-xl font-semibold">Đã tạo chuyến đi</h2>
    <p className="mt-2">Mã tham gia chỉ hiển thị lần này. Hãy lưu lại hoặc cấp mã mới nếu bị mất.</p>
    <p className="my-4 rounded bg-emerald-50 p-4 text-center font-mono text-2xl tracking-widest">{state.joinCode}</p>
    {state.qr && <Image src={state.qr} width={160} height={160} unoptimized alt="Mã QR cho nhóm tham gia"/>}
    <a className="underline" href={`/staff/trips/${state.tripId}`}>Mở chuyến đi</a>
  </section>;

  return <form action={action} className="mt-8 space-y-5">
    <input type="hidden" name="organizationId" value={organizationId} />
    <p>Tổ chức: <strong>{organizationName}</strong></p>
    {classes.length ? <label className="block">Lớp
      <select className="mt-1 block w-full rounded border p-2" name="classId" required defaultValue="">
        <option value="" disabled>Chọn lớp</option>{classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label> : <p role="alert">Tổ chức chưa có lớp. Hãy tạo lớp trước.</p>}
    {scripts.length ? <label className="block">Kịch bản đã qua hai bước duyệt
      <select className="mt-1 block w-full rounded border p-2" name="scriptDraftId" required defaultValue="">
        <option value="" disabled>Chọn kịch bản</option>{scripts.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
    </label> : <p role="alert">Chưa có kịch bản đủ điều kiện sử dụng.</p>}
    <label className="block">Tên chuyến đi
      <input className="mt-1 block w-full rounded border p-2" name="name" maxLength={160} required />
    </label>
    <label className="block">Thời gian dự kiến (giờ Việt Nam)
      <input className="mt-1 block w-full rounded border p-2" name="scheduledAt" type="datetime-local" />
    </label>
    <label className="block">Số học sinh tối đa mỗi nhóm
      <input className="mt-1 block w-full rounded border p-2" name="maxGroupSize" type="number" min={1} max={1000} defaultValue={6} required />
    </label>
    {state.error && <p role="alert">{state.error}</p>}
    <button className="rounded bg-emerald-800 px-4 py-3 text-white disabled:opacity-50" disabled={pending || !classes.length || !scripts.length}>
      {pending ? "Đang tạo…" : "Tạo chuyến đi"}
    </button>
  </form>;
}

export function TripCodePanel({ tripId, active }: { tripId: string; active: boolean }) {
  const [state, action, pending] = useActionState(rotateTripJoinCodeAction, {});
  return <section className="mt-8 rounded border p-5">
    <h2 className="text-xl font-semibold">Mã tham gia</h2>
    {active ? <p className="mt-2">Đang có mã hiệu lực. Mã chỉ hiển thị lúc cấp; nếu cần khôi phục, hãy cấp lại để thu hồi mã cũ.</p> : <p className="mt-2">Chưa có mã hiệu lực.</p>}
    {state.qr && <Image src={state.qr} width={160} height={160} unoptimized alt="Mã QR cho nhóm tham gia"/>}
    {state.joinCode && <p className="my-4 rounded bg-emerald-50 p-4 text-center font-mono text-2xl tracking-widest" aria-live="polite">{state.joinCode}</p>}
    {state.error && <p role="alert">{state.error}</p>}
    <form action={action}>
      <input type="hidden" name="tripId" value={tripId} />
      <button className="mt-4 rounded border px-4 py-3 disabled:opacity-50" disabled={pending}>
        {pending ? "Đang cấp…" : active ? "Thu hồi mã cũ và cấp mã mới" : "Cấp mã tham gia"}
      </button>
    </form>
  </section>;
}
