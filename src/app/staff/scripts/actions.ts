"use server";
import { redirect } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import { canManageScripts } from "@/lib/auth/permissions";
import { findOrganization } from "@/lib/organizations/repository";
import { accountOrganizationId } from "@/lib/scripts/repository";
import { generateScriptDraft } from "@/lib/scripts/generation";
import { validOrganizationId, type ArticleInput } from "@/lib/scripts/schema";

export async function createDraft(form: FormData) {
  const account = await requireAccount();
  if (!canManageScripts(account.role)) redirect("/staff");
  const requested = String(form.get("organizationId") ?? "");
  const organizationId = accountOrganizationId(account, requested || undefined);
  if (!organizationId || !validOrganizationId(organizationId) || !await findOrganization(organizationId)) redirect("/staff/scripts/new?error=organization");
  const titles = form.getAll("articleTitle").map((value) => typeof value === "string" ? value.trim() : "");
  const urls = form.getAll("articleUrl").map((value) => typeof value === "string" ? value.trim() : "");
  const contents = form.getAll("articleContent").map((value) => typeof value === "string" ? value.trim() : "");
  const articles: ArticleInput[] = titles.map((title, index) => ({ title, url: urls[index] ?? "", content: contents[index] ?? "" })).filter((article) => article.title || article.url || article.content);
  const sourceIds = form.getAll("sourceDocumentId").filter((value): value is string => typeof value === "string");
  try {
    const id = await generateScriptDraft({ organizationId, articles, sourceIds, createdBy: account.email });
    redirect(`/staff/scripts/${id}`);
  } catch (error) {
    if (error && typeof error === "object" && "digest" in error && typeof error.digest === "string" && error.digest.startsWith("NEXT_REDIRECT")) throw error;
    const message = error instanceof Error ? error.message : "Không thể tạo bản nháp.";
    redirect(`/staff/scripts/new?error=${encodeURIComponent(message)}`);
  }
}
