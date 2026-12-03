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

export async function importJourney(form:FormData) {
  const account=await requireAccount();
  const {findJourney,customizeJourney}=await import("@/lib/journeys/catalog");
  const {findSourceDocuments,saveDraft}=await import("@/lib/scripts/repository");
  const org=accountOrganizationId(account,String(form.get("organizationId")??""));
  const journey=findJourney(form.get("journey"));
  const source=String(form.get("source")??"");
  if(!org||!validOrganizationId(org)||!journey||!validOrganizationId(source))redirect("/staff/scripts/new?error="+encodeURIComponent("Chọn tổ chức, tuyến và tài liệu nguồn."));
  const docs=await findSourceDocuments(org,[source]);
  if(docs.length!==1)redirect("/staff/scripts/new?error="+encodeURIComponent("Tài liệu không thuộc tổ chức."));
  const minutes=Number(form.get("minutes")||60);
  const selected=journey.id==="J10"?customizeJourney(journey,String(form.get("theme")||"people"),[30,60,90].includes(minutes)?minutes:60,form.get("walk")==="short"):journey;
  const stages=selected.stops.filter(s=>s.poi!==0);
  const content={schemaVersion:1 as const,title:journey.title,synopsis:journey.desc,story:journey.desc,
    extensions:{journeyId:journey.id,stagePhotos:stages.map(s=>s.photo)},tasks:stages.map(s=>({title:s.name,content:"Đọc tài liệu của đoàn và quan sát tại điểm.",question:s.question,
    hints:["Tìm chi tiết liên quan trên bảng giới thiệu.","Đối chiếu quan sát với một đoạn trong tài liệu nguồn."],sourceIds:[source],unverifiedClaims:[]}))};
  const id=await saveDraft({organizationId:org,content,sourceIds:[source],createdBy:account.email,provider:"heritage",model:"catalog-v1",inputTokens:0,outputTokens:0,costUsd:0});
  redirect("/staff/scripts/"+id);
}
