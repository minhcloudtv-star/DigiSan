"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import { assignExpertReviewer, ScriptReviewError, submitExpertDecision, submitTeacherReview, type ActivityInput, type ExpertReviewOutcome } from "@/lib/scripts/review";
import { isScriptId } from "@/lib/scripts/repository";

export async function assignExpert(form: FormData) {
  const account = await requireAccount();
  const draftId = String(form.get("draftId") ?? "");
  const email = String(form.get("reviewerEmail") ?? "");
  if (account.role !== "admin") redirect("/staff/scripts/review?error=permission");
  if (!isScriptId(draftId)) redirect("/staff/scripts/review?error=invalid");
  try {
    await assignExpertReviewer(draftId, email, account);
    revalidatePath("/staff/scripts/review");
    revalidatePath(`/staff/scripts/review/${draftId}`);
  } catch (error) {
    if (error instanceof ScriptReviewError) redirect(`/staff/scripts/review/${draftId}?error=${encodeURIComponent(error.message)}`);
    redirect(`/staff/scripts/review/${draftId}?error=failed`);
  }
  redirect(`/staff/scripts/review/${draftId}?assigned=1`);
}

export async function decideExpertReview(form: FormData) {
  const account = await requireAccount();
  const draftId = String(form.get("draftId") ?? "");
  const expectedHistoryHash = String(form.get("historyHash") ?? "");
  const expectedHistoryRevision = Number(form.get("historyRevision"));
  const outcome = String(form.get("outcome") ?? "") as ExpertReviewOutcome;
  const comment = String(form.get("comment") ?? "");
  if (account.role !== "expert") redirect("/staff/scripts/review?error=permission");
  if (!isScriptId(draftId)) redirect("/staff/scripts/review?error=invalid");
  try {
    await submitExpertDecision({ draftId, expectedHistoryHash, expectedHistoryRevision, outcome, comment, actor: account });
    revalidatePath("/staff/scripts/review");
    revalidatePath(`/staff/scripts/review/${draftId}`);
  } catch (error) {
    if (error instanceof ScriptReviewError) redirect(`/staff/scripts/review/${draftId}?error=${encodeURIComponent(error.message)}`);
    redirect(`/staff/scripts/review/${draftId}?error=failed`);
  }
  redirect(`/staff/scripts/review/${draftId}?saved=1`);
}

export async function decideTeacherReview(form: FormData) {
  const account = await requireAccount();
  const draftId = String(form.get("draftId") ?? "");
  if (account.role !== "teacher") redirect("/staff/scripts/teacher-review?error=permission");
  if (!isScriptId(draftId)) redirect("/staff/scripts/teacher-review?error=invalid");
  const titles = form.getAll("activityTitle");
  const contents = form.getAll("activityContent");
  const questions = form.getAll("activityQuestion");
  const hints = form.getAll("activityHints");
  const activities: ActivityInput[] = titles.map((title, index) => ({
    title: typeof title === "string" ? title : "",
    content: typeof contents[index] === "string" ? contents[index] as string : "",
    question: typeof questions[index] === "string" ? questions[index] as string : "",
    hints: typeof hints[index] === "string" ? (hints[index] as string).split("\n").map((hint) => hint.trim()).filter(Boolean) : [],
  }));
  try {
    await submitTeacherReview({
      draftId,
      expectedHistoryHash: String(form.get("historyHash") ?? ""),
      expectedActivityHash: String(form.get("activityHash") ?? ""),
      expectedHistoryRevision: Number(form.get("historyRevision")),
      activities,
      actor: account,
    });
    revalidatePath("/staff/scripts/teacher-review");
    revalidatePath(`/staff/scripts/teacher-review/${draftId}`);
    revalidatePath(`/staff/scripts/${draftId}`);
  } catch (error) {
    if (error instanceof ScriptReviewError) redirect(`/staff/scripts/teacher-review/${draftId}?error=${encodeURIComponent(error.message)}`);
    redirect(`/staff/scripts/teacher-review/${draftId}?error=failed`);
  }
  redirect(`/staff/scripts/teacher-review/${draftId}?saved=1`);
}
