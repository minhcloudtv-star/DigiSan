import { test, expect, type Page } from "@playwright/test";
import { testPassword } from "./fixtures/auth";
import { organizationCode, testDb } from "./fixtures/organizations";
import { validateTeacher, validateClass } from "../src/lib/people/validation";
const db = testDb;
async function login(page: Page, role = "admin") {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(`${role}@example.test`);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(testPassword);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/staff$/);
}
async function organization() {
  const pool = db();
  try {
    const code = organizationCode();
    return (await pool.query("INSERT INTO organizations(id,code,name,type) VALUES(gen_random_uuid(),$1,'M4 kiểm thử','school') RETURNING id", [code])).rows[0].id as string;
  } finally { await pool.end(); }
}
test("admin tạo giáo viên và lớp có quan hệ tổ chức/giáo viên", async ({ page }) => {
  await login(page);
  const organizationId = await organization();
  await page.goto(`/staff/teachers/new`);
  await page.getByLabel("Tổ chức").selectOption(organizationId);
  await page.getByLabel("Họ tên").fill("Giáo viên M4");
  await page.getByLabel("Email (tùy chọn)").fill("m4@example.test");
  await page.getByRole("button", { name: "Lưu giáo viên" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu hồ sơ.");
  const url = page.url();
  const teacherId = url.split("/").at(-1)!.split("?")[0];
  await page.goto(`/staff/classes/new?organizationId=${organizationId}`);
  await page.getByLabel("Tổ chức").selectOption(organizationId);
  await page.getByLabel("Giáo viên phụ trách (tùy chọn)").selectOption(teacherId);
  await page.getByLabel("Tên lớp").fill("Lớp M4");
  await page.getByLabel("Khối (tùy chọn)").fill("8");
  await page.getByLabel("Năm học (tùy chọn)").fill("2026-2027");
  await page.getByRole("button", { name: "Lưu lớp" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu hồ sơ.");
  await page.reload();
  await expect(page.getByLabel("Tên lớp")).toHaveValue("Lớp M4");
  const pool = db();
  try {
    const result = await pool.query("SELECT c.name,c.grade,c.school_year,t.name AS teacher_name FROM classes c JOIN teachers t ON t.id=c.teacher_id WHERE c.organization_id=$1", [organizationId]);
    expect(result.rows[0]).toEqual({name:"Lớp M4",grade:"8",school_year:"2026-2027",teacher_name:"Giáo viên M4"});
  } finally { await pool.end(); }
});
test("teacher/expert/khách không được quản lý giáo viên hoặc lớp", async ({ page }) => {
  for (const path of ["/staff/teachers", "/staff/teachers/new", "/staff/classes", "/staff/classes/new"]) {
    await page.goto(path); await expect(page).toHaveURL(/\/login$/);
  }
  for (const role of ["teacher", "expert"]) {
    await login(page, role);
    for (const path of ["/staff/teachers", "/staff/teachers/new", "/staff/classes", "/staff/classes/new"]) {
      await page.goto(path); await expect(page.getByRole("heading", {name:"Không có quyền truy cập"})).toBeVisible();
    }
    await page.goto("/staff"); await page.getByRole("button", {name:"Đăng xuất"}).click();
  }
});
test("validation từ chối dữ liệu không hợp lệ", () => {
  const teacher = new FormData(); teacher.set("organizationId","bad");teacher.set("name"," ");teacher.set("email","bad");expect(validateTeacher(teacher)).toBeNull();
  const schoolClass = new FormData();schoolClass.set("organizationId","bad");schoolClass.set("teacherId","bad");schoolClass.set("name","");schoolClass.set("grade","");schoolClass.set("schoolYear","");expect(validateClass(schoolClass)).toBeNull();
});
