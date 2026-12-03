"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionCookie } from "@/lib/participation/access";
import {
  LearningError,
  askTutor,
  checkIn,
  hint,
  submitAnswer,
} from "@/lib/learning/repository";

export async function groupAction(form: FormData) {
  const session = (await cookies()).get(sessionCookie)?.value ?? "";
  const number = (key: string) => {
    const v = form.get(key);
    return typeof v === "string" && v.trim() ? Number(v) : NaN;
  };
  const stage = number("stage");
  try {
    switch (form.get("operation")) {
      case "gps":
        await checkIn(session, stage, {
          latitude: number("latitude"),
          longitude: number("longitude"),
          accuracy: number("accuracy"),
          timestamp: number("timestamp"),
        });
        break;
      case "answer":
        await submitAnswer(session, stage, String(form.get("answer") ?? ""));
        break;
      case "hint":
        await hint(session, stage);
        break;
      case "ask":
        await askTutor(session, stage, String(form.get("question") ?? ""));
        break;
      default:
        throw new LearningError("Thao tác không hợp lệ.");
    }
  } catch (error) {
    redirect(
      "/group?error=" +
        encodeURIComponent(
          error instanceof LearningError
            ? error.message
            : "Chưa thể thực hiện. Vui lòng thử lại.",
        ),
    );
  }
  redirect("/group");
}
