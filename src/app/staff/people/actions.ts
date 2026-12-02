"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { findOrganization } from "@/lib/organizations/repository";
import { findTeacher, saveTeacher, saveClass } from "@/lib/people/repository";
import { validateTeacher, validateClass, isPersonId } from "@/lib/people/validation";
export type PeopleSaveState = { error: string };
const denied: PeopleSaveState = { error: "Không có quyền quản lý giáo viên và lớp." };
export async function saveTeacherAction(id: string | null, _state: PeopleSaveState, form: FormData): Promise<PeopleSaveState> {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return denied;
  const data = validateTeacher(form);
  if (!data || (id !== null && !isPersonId(id))) return { error: "Dữ liệu giáo viên không hợp lệ." };
  try {
    if (!await findOrganization(data.organizationId)) return { error: "Không tìm thấy tổ chức." };
    const saved = await saveTeacher(data, id ?? undefined);
    if (!saved) return { error: "Không tìm thấy giáo viên." };
    revalidatePath("/staff/teachers");
    revalidatePath("/staff/classes");
    redirect(`/staff/teachers/${saved}?saved=1`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error && typeof error.digest === "string" && error.digest.startsWith("NEXT_REDIRECT")) throw error;
    return { error: "Không thể lưu hồ sơ giáo viên." };
  }
}
export async function saveClassAction(id: string | null, _state: PeopleSaveState, form: FormData): Promise<PeopleSaveState> {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return denied;
  const data = validateClass(form);
  if (!data || (id !== null && !isPersonId(id))) return { error: "Dữ liệu lớp không hợp lệ." };
  try {
    if (!await findOrganization(data.organizationId)) return { error: "Không tìm thấy tổ chức." };
    if (data.teacherId) {
      const teacher = await findTeacher(data.teacherId);
      if (!teacher || teacher.organizationId !== data.organizationId) return { error: "Giáo viên phải thuộc cùng tổ chức với lớp." };
    }
    const saved = await saveClass(data, id ?? undefined);
    if (!saved) return { error: "Không tìm thấy lớp." };
    revalidatePath("/staff/classes");
    redirect(`/staff/classes/${saved}?saved=1`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error && typeof error.digest === "string" && error.digest.startsWith("NEXT_REDIRECT")) throw error;
    return { error: "Không thể lưu hồ sơ lớp." };
  }
}
