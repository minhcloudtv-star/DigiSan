import { randomUUID } from "node:crypto";
import { getDb } from "../db";
import { isPersonId, type ClassInput, type TeacherInput } from "./validation";
export type Teacher = TeacherInput & { id: string };
export type SchoolClass = ClassInput & { id: string; teacherName: string | null };
export async function listTeachers(organizationId: string): Promise<Teacher[]> {
  return (await getDb().query<Teacher>("SELECT id,organization_id AS \"organizationId\",name,email FROM teachers WHERE organization_id=$1 ORDER BY name,id", [organizationId])).rows;
}
export async function findTeacher(id: string): Promise<Teacher | null> {
  if (!isPersonId(id)) return null;
  return (await getDb().query<Teacher>("SELECT id,organization_id AS \"organizationId\",name,email FROM teachers WHERE id=$1", [id])).rows[0] ?? null;
}
export async function findTeacherInOrganization(id: string, organizationId: string): Promise<Teacher | null> {
  if (!isPersonId(id)) return null;
  return (await getDb().query<Teacher>("SELECT id,organization_id AS \"organizationId\",name,email FROM teachers WHERE id=$1 AND organization_id=$2", [id, organizationId])).rows[0] ?? null;
}
export async function saveTeacher(data: TeacherInput, id?: string) {
  const result = await getDb().query<{ id: string }>(id
    ? "UPDATE teachers SET organization_id=$1,name=$2,email=$3 WHERE id=$4 RETURNING id"
    : "INSERT INTO teachers(organization_id,name,email,id) VALUES($1,$2,$3,$4) RETURNING id", [data.organizationId,data.name,data.email,id ?? randomUUID()]);
  return result.rows[0]?.id ?? null;
}
export async function listClasses(organizationId: string): Promise<SchoolClass[]> {
  return (await getDb().query<SchoolClass>("SELECT c.id,c.organization_id AS \"organizationId\",c.teacher_id AS \"teacherId\",c.name,c.grade,c.school_year AS \"schoolYear\",t.name AS \"teacherName\" FROM classes c LEFT JOIN teachers t ON t.id=c.teacher_id WHERE c.organization_id=$1 ORDER BY c.name,c.id", [organizationId])).rows;
}
export async function findClass(id: string): Promise<SchoolClass | null> {
  if (!isPersonId(id)) return null;
  return (await getDb().query<SchoolClass>("SELECT c.id,c.organization_id AS \"organizationId\",c.teacher_id AS \"teacherId\",c.name,c.grade,c.school_year AS \"schoolYear\",t.name AS \"teacherName\" FROM classes c LEFT JOIN teachers t ON t.id=c.teacher_id WHERE c.id=$1", [id])).rows[0] ?? null;
}
export async function saveClass(data: ClassInput,id?: string) {
  const result=await getDb().query<{id:string}>(id
    ? "UPDATE classes SET organization_id=$1,teacher_id=$2,name=$3,grade=$4,school_year=$5 WHERE id=$6 RETURNING id"
    : "INSERT INTO classes(organization_id,teacher_id,name,grade,school_year,id) VALUES($1,$2,$3,$4,$5,$6) RETURNING id",[data.organizationId,data.teacherId,data.name,data.grade,data.schoolYear,id??randomUUID()]);
  return result.rows[0]?.id??null;
}
