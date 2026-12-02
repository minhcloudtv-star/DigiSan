"use server";
import { redirect } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import { isTripId } from "@/lib/trips/schema";
import {
  LearningError,
  configurePoint,
  grade,
} from "@/lib/learning/repository";
export async function manageLearning(form: FormData) {
  const account = await requireAccount(),
    trip = String(form.get("trip") ?? "");
  if (!isTripId(trip)) redirect("/staff/trips");
  const num = (k: string) => {
    const v = form.get(k);
    return typeof v === "string" && v.trim() ? Number(v) : NaN;
  };
  const url = "/staff/trips/" + trip + "/learning";
  try {
    if (form.get("operation") === "grade")
      await grade(
        trip,
        String(form.get("group") ?? ""),
        num("stage"),
        num("score"),
        account,
      );
    else
      await configurePoint(
        trip,
        num("stage"),
        {
          latitude: num("latitude"),
          longitude: num("longitude"),
          radius: num("radius"),
        },
        account,
      );
  } catch (e) {
    redirect(
      url +
        "?error=" +
        encodeURIComponent(
          e instanceof LearningError ? e.message : "Chưa thể lưu thay đổi.",
        ),
    );
  }
  redirect(url + "?saved=1");
}
