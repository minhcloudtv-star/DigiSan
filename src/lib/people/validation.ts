export type TeacherInput = { organizationId: string; name: string; email: string | null };
export type ClassInput = { organizationId: string; teacherId: string | null; name: string; grade: string; schoolYear: string };
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function value(form: FormData, key: string): string | null {
  const item = form.get(key);
  return typeof item === "string" ? item.trim() : null;
}
export function validateTeacher(form: FormData): TeacherInput | null {
  const organizationId = value(form, "organizationId"), name = value(form, "name"), email = value(form, "email");
  if (!organizationId || !uuid.test(organizationId) || !name || name.length > 200 || email === null) return null;
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return null;
  return { organizationId, name, email: email || null };
}
export function validateClass(form: FormData): ClassInput | null {
  const organizationId = value(form, "organizationId"), teacherId = value(form, "teacherId"), name = value(form, "name"), grade = value(form, "grade"), schoolYear = value(form, "schoolYear");
  if (!organizationId || !uuid.test(organizationId) || !name || name.length > 120 || grade === null || grade.length > 40 || schoolYear === null || schoolYear.length > 20) return null;
  if (teacherId && !uuid.test(teacherId)) return null;
  return { organizationId, teacherId: teacherId || null, name, grade, schoolYear };
}
export const isPersonId = (id: string) => uuid.test(id);
