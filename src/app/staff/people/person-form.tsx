"use client";
import { useActionState } from "react";
import type { Organization } from "@/lib/organizations/repository";
import type { Teacher, SchoolClass } from "@/lib/people/repository";
import { saveTeacherAction, saveClassAction } from "./actions";
const field = "rounded border bg-white p-3";
export function TeacherForm({organizations,teacher}:{organizations:Organization[];teacher?:Teacher}){
 const [state,action,pending]=useActionState(saveTeacherAction.bind(null,teacher?.id??null),{error:""});
 return <form action={action} className="mt-6 flex max-w-xl flex-col gap-4">{state.error&&<p role="alert" aria-label="Lỗi giáo viên">{state.error}</p>}
 <label className="flex flex-col gap-2">Tổ chức<select name="organizationId" required defaultValue={teacher?.organizationId??""} className={field}><option value="" disabled>Chọn tổ chức</option>{organizations.map(o=><option key={o.id} value={o.id}>{o.name} ({o.code})</option>)}</select></label>
 <label className="flex flex-col gap-2">Họ tên<input name="name" required maxLength={200} defaultValue={teacher?.name} className={field}/></label>
 <label className="flex flex-col gap-2">Email (tùy chọn)<input name="email" type="email" maxLength={254} defaultValue={teacher?.email??""} className={field}/></label>
 <button disabled={pending||organizations.length===0} className="rounded bg-emerald-800 p-3 text-white">{pending?"Đang lưu…":"Lưu giáo viên"}</button></form>;
}
export function ClassForm({organizations,teachers,schoolClass}:{organizations:Organization[];teachers:Teacher[];schoolClass?:SchoolClass}){
 const [state,action,pending]=useActionState(saveClassAction.bind(null,schoolClass?.id??null),{error:""});
 return <form action={action} className="mt-6 flex max-w-xl flex-col gap-4">{state.error&&<p role="alert" aria-label="Lỗi lớp">{state.error}</p>}
 <label className="flex flex-col gap-2">Tổ chức<select name="organizationId" required defaultValue={schoolClass?.organizationId??""} className={field}><option value="" disabled>Chọn tổ chức</option>{organizations.map(o=><option key={o.id} value={o.id}>{o.name} ({o.code})</option>)}</select></label>
 <label className="flex flex-col gap-2">Giáo viên phụ trách (tùy chọn)<select name="teacherId" defaultValue={schoolClass?.teacherId??""} className={field}><option value="">Chưa phân công</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
 <label className="flex flex-col gap-2">Tên lớp<input name="name" required maxLength={120} defaultValue={schoolClass?.name} className={field}/></label>
 <label className="flex flex-col gap-2">Khối (tùy chọn)<input name="grade" maxLength={40} defaultValue={schoolClass?.grade} className={field}/></label>
 <label className="flex flex-col gap-2">Năm học (tùy chọn)<input name="schoolYear" maxLength={20} defaultValue={schoolClass?.schoolYear} className={field}/></label>
 <button disabled={pending||organizations.length===0} className="rounded bg-emerald-800 p-3 text-white">{pending?"Đang lưu…":"Lưu lớp"}</button></form>;
}
