"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAccount } from "@/lib/auth/session";
import { canManageOrganizations } from "@/lib/auth/permissions";
import { saveDocument } from "@/lib/documents/repository";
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
