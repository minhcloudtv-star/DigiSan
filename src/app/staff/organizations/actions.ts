"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { validateOrganization, isOrganizationId } from "@/lib/organizations/validation";
import { saveOrganization } from "@/lib/organizations/repository";
export type SaveState = { error: string };
export async function save(id: string | null, _previous: SaveState, form: FormData): Promise<SaveState> {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return { error: "Không có quyền quản lý tổ chức." };
  const data = validateOrganization(form);
  if (!data || (id !== null && !isOrganizationId(id))) return { error: "Dữ liệu không hợp lệ. Kiểm tra mã, tên, loại đơn vị và độ dài các trường." };
  let saved;
  try { saved = await saveOrganization(data, id ?? undefined); }
  catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") return { error: "Mã đơn vị đã tồn tại." };
    return { error: "Không thể lưu hồ sơ. Vui lòng thử lại sau." };
  }
  if (!saved) return { error: "Không tìm thấy hồ sơ." };
  revalidatePath("/staff/organizations");
  redirect(`/staff/organizations/${saved}?saved=1`);
}
