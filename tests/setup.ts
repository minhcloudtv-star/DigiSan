import { testDb } from "./fixtures/organizations";
import { testOrganizationId, testTeacherId, testM8OrganizationId, testM8TeacherId } from "./fixtures/auth";
// Prepare the organization scope and compile routes before browser tests.
export default async function setup() {
  const db = testDb();
  try {
    await db.query("INSERT INTO organizations(id,code,name,type) VALUES($1,'M6_TEST_ORG','M6 kiểm thử','school') ON CONFLICT (id) DO NOTHING", [testOrganizationId]);
    await db.query("INSERT INTO teachers(id,organization_id,name,email) VALUES($1,$2,'Giáo viên kiểm thử','teacher@example.test') ON CONFLICT (id) DO NOTHING", [testTeacherId, testOrganizationId]);
    await db.query("INSERT INTO organizations(id,code,name,type) VALUES($1,'M8_TEST_ORG','M8 kiểm thử','school') ON CONFLICT (id) DO NOTHING", [testM8OrganizationId]);
    await db.query("INSERT INTO teachers(id,organization_id,name,email) VALUES($1,$2,'Giáo viên M8 kiểm thử','m8-teacher@example.test') ON CONFLICT (id) DO NOTHING", [testM8TeacherId, testM8OrganizationId]);
  }
  finally { await db.end(); }
  for (const path of ["/login", "/staff", "/staff/admin", "/staff/organizations", "/staff/organizations/new", "/staff/organizations/00000000-0000-0000-0000-000000000000", "/staff/teachers", "/staff/teachers/new", "/staff/teachers/00000000-0000-0000-0000-000000000000", "/staff/classes", "/staff/classes/new", "/staff/classes/00000000-0000-0000-0000-000000000000", "/staff/documents", "/staff/documents/new", "/staff/documents/00000000-0000-0000-0000-000000000000", "/staff/scripts", "/staff/scripts/new", "/staff/scripts/00000000-0000-0000-0000-000000000000", "/staff/scripts/review", "/staff/scripts/review/00000000-0000-0000-0000-000000000000", "/staff/scripts/teacher-review", "/staff/scripts/teacher-review/00000000-0000-0000-0000-000000000000", "/staff/trips", "/staff/trips/new", "/staff/trips/00000000-0000-0000-0000-000000000000"]) {
    const response = await fetch(`http://127.0.0.1:3100${path}`);
    if (!response.ok) throw new Error(`Cannot prepare route ${path}: ${response.status}`);
    await response.text();
  }
}
