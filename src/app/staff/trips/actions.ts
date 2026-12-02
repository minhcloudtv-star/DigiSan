"use server";

import QRCode from "qrcode";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import {
  addTripGroup, changeTripStatus, createTrip, removeTripGroup, rotateTripJoinCode, TripError, updateTrip,
} from "@/lib/trips/repository";
import type { TripStatus } from "@/lib/trips/schema";

export type TripActionState = { tripId?: string; joinCode?: string; qr?: string; error?: string };

function formText(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function parseScheduledAt(formData: FormData) {
  const value = formText(formData, "scheduledAt").trim();
  return value ? `${value}:00+07:00` : "";
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof TripError ? error.message : fallback;
}

export async function createTripAction(_previousState: TripActionState, formData: FormData): Promise<TripActionState> {
  const account = await requireAccount();
  try {
    const result = await createTrip({
      organizationId: formText(formData, "organizationId"),
      classId: formText(formData, "classId"),
      scriptDraftId: formText(formData, "scriptDraftId"),
      name: formText(formData, "name"),
      maxGroupSize: Number(formText(formData, "maxGroupSize")),
      scheduledAt: parseScheduledAt(formData),
    }, account);
    revalidatePath("/staff/trips");
    return { tripId: result.id, joinCode: result.joinCode, qr: await QRCode.toDataURL(result.joinCode) };
  } catch (error) {
    return { error: errorMessage(error, "Không thể tạo chuyến đi.") };
  }
}

export async function updateTripAction(formData: FormData): Promise<void> {
  const account = await requireAccount();
  const id = formText(formData, "tripId");
  try {
    await updateTrip({
      id,
      classId: formText(formData, "classId"),
      scriptDraftId: formText(formData, "scriptDraftId"),
      name: formText(formData, "name"),
      maxGroupSize: Number(formText(formData, "maxGroupSize")),
      scheduledAt: parseScheduledAt(formData),
    }, account);
    revalidatePath("/staff/trips");
    revalidatePath(`/staff/trips/${id}`);
  } catch (error) {
    const message = encodeURIComponent(errorMessage(error, "Không thể cập nhật chuyến đi."));
    redirect(`/staff/trips/${id}?error=${message}`);
  }
  redirect(`/staff/trips/${id}`);
}

export async function addTripGroupAction(formData: FormData): Promise<void> {
  const account = await requireAccount();
  const tripId = formText(formData, "tripId");
  try {
    await addTripGroup(tripId, formText(formData, "name"), account);
    revalidatePath(`/staff/trips/${tripId}`);
  } catch (error) {
    const message = encodeURIComponent(errorMessage(error, "Không thể thêm nhóm."));
    redirect(`/staff/trips/${tripId}?error=${message}`);
  }
  redirect(`/staff/trips/${tripId}`);
}

export async function removeTripGroupAction(formData: FormData): Promise<void> {
  const account = await requireAccount();
  const tripId = formText(formData, "tripId");
  try {
    await removeTripGroup(tripId, formText(formData, "groupId"), account);
    revalidatePath(`/staff/trips/${tripId}`);
  } catch (error) {
    const message = encodeURIComponent(errorMessage(error, "Không thể xóa nhóm."));
    redirect(`/staff/trips/${tripId}?error=${message}`);
  }
  redirect(`/staff/trips/${tripId}`);
}

export async function rotateTripJoinCodeAction(_previousState: TripActionState, formData: FormData): Promise<TripActionState> {
  const account = await requireAccount();
  const tripId = formText(formData, "tripId");
  try {
    const joinCode = await rotateTripJoinCode(tripId, account);
    revalidatePath(`/staff/trips/${tripId}`);
    return { joinCode, qr: await QRCode.toDataURL(joinCode) };
  } catch (error) {
    return { error: errorMessage(error, "Không thể cấp lại mã tham gia.") };
  }
}

export async function changeTripStatusAction(formData: FormData): Promise<void> {
  const account = await requireAccount();
  const tripId = formText(formData, "tripId");
  const nextStatus = formText(formData, "status") as TripStatus;
  if (!["planned", "in_progress", "completed", "cancelled"].includes(nextStatus)) {
    redirect(`/staff/trips/${tripId}?error=${encodeURIComponent("Trạng thái không hợp lệ.")}`);
  }
  try {
    await changeTripStatus(tripId, nextStatus as "planned" | "in_progress" | "completed" | "cancelled", account);
    revalidatePath("/staff/trips");
    revalidatePath(`/staff/trips/${tripId}`);
  } catch (error) {
    const message = encodeURIComponent(errorMessage(error, "Không thể cập nhật trạng thái chuyến đi."));
    redirect(`/staff/trips/${tripId}?error=${message}`);
  }
  redirect(`/staff/trips/${tripId}`);
}

export async function recoverDevice(_previous:string,form:FormData) {
  const {issueRecovery}=await import("@/lib/participation/access");
  const code=await issueRecovery(formText(form,"trip"),formText(form,"group"),await requireAccount());
  return code ? code+" · có hiệu lực 10 phút" : "Nhóm chưa có phiên hoặc không thể cấp mã.";
}
