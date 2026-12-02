"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { saveDocument } from "@/lib/documents/repository";
import { assignLegacyDocument } from "@/lib/scripts/repository";
import { isDocumentId } from "@/lib/documents/validation";
import { findOrganization } from "@/lib/organizations/repository";
import { validateTextDocument } from "@/lib/documents/validation";

export async function uploadDocument(form: FormData) {
  const account = await requireAccount();
  if (!canManageOrganizations(account.role)) return;
  const file = form.get("document");
  if (!(file instanceof File)) redirect("/staff/documents/new?error=invalid");
  const document = await validateTextDocument(file);
  if (!document) redirect("/staff/documents/new?error=invalid");
  const id = await saveDocument(document.filename, document.content, account.email);
  revalidatePath("/staff/documents");
  redirect(`/staff/documents/${id}`);
}

export async function assignLegacySource(form: FormData) {
  const account = await requireAccount();
  if (account.role !== "admin") redirect("/staff");
  const id = String(form.get("documentId") ?? ""), organizationId = String(form.get("organizationId") ?? "");
  const title = String(form.get("title") ?? "").trim(), sourceUrl = String(form.get("sourceUrl") ?? "").trim();
  if (!isDocumentId(id) || !isDocumentId(organizationId) || !title || title.length > 300) redirect(`/staff/documents/${id}?error=invalid`);
  try { const url = new URL(sourceUrl); if (url.protocol !== "https:" || url.username || url.password) throw new Error(); }
  catch { redirect(`/staff/documents/${id}?error=invalid`); }
  if (!await findOrganization(organizationId)) redirect(`/staff/documents/${id}?error=invalid`);
  if (!await assignLegacyDocument(id, organizationId, title, sourceUrl)) redirect(`/staff/documents/${id}?error=assigned`);
  redirect(`/staff/documents/${id}?assigned=1`);
}
