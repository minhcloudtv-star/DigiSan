export type OrganizationInput = { code: string; name: string; type: "school" | "education_unit"; address: string };
export function validateOrganization(form: FormData): OrganizationInput | null {
  const code = form.get("code"), name = form.get("name"), type = form.get("type"), address = form.get("address") ?? "";
  if (typeof code !== "string" || typeof name !== "string" || typeof address !== "string") return null;
  const normalized = code.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{1,40}$/.test(normalized) || !name.trim() || name.trim().length > 200 || address.trim().length > 500 || (type !== "school" && type !== "education_unit")) return null;
  return { code: normalized, name: name.trim(), type, address: address.trim() };
}
export const isOrganizationId = (id: string) => /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id);
