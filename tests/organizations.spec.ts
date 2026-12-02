import { test, expect, type Page } from "@playwright/test";
import { testPassword } from "./fixtures/auth";
import { organizationCode, testDb } from "./fixtures/organizations";
import { validateOrganization } from "../src/lib/organizations/validation";
const base = "/staff/organizations";
async function login(page: Page, role = "admin") {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(`${role}@example.test`);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(testPassword);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/staff$/);
}
async function fill(page: Page, code: string, name = "Trường kiểm thử") {
  await page.getByLabel("Mã đơn vị", { exact: true }).fill(code);
  await page.getByLabel("Tên đơn vị", { exact: true }).fill(name);
}
test("admin tạo, sửa, tải lại và đọc dữ liệu từ PostgreSQL", async ({ page }) => {
  await login(page);
  const code = organizationCode();
  await page.getByRole("link", { name: "Quản lý tổ chức" }).click();
  await page.getByRole("link", { name: "Tạo hồ sơ tổ chức" }).click();
  await fill(page, code.toLowerCase());
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu hồ sơ.");
  await expect(page.getByLabel("Mã đơn vị", { exact: true })).toHaveValue(code);
  await expect(page.getByLabel("Địa chỉ (tùy chọn)")).toHaveValue("");
  await page.getByLabel("Tên đơn vị", { exact: true }).fill("Đơn vị đã sửa");
  await page.getByLabel("Loại đơn vị").selectOption("education_unit");
  await page.getByLabel("Địa chỉ (tùy chọn)").fill("Quảng Trị");
  const saved = page.waitForResponse(response =>
    new URL(response.url()).pathname.startsWith(base + "/") &&
    response.request().method() === "POST" && response.status() < 400
  );
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await saved;
  await expect(page.getByRole("status")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Tên đơn vị", { exact: true })).toHaveValue("Đơn vị đã sửa");
  const db = testDb();
  try { const result = await db.query("SELECT name,type,address FROM organizations WHERE code=$1", [code]); expect(result.rows[0]).toEqual({ name: "Đơn vị đã sửa", type: "education_unit", address: "Quảng Trị" }); } finally { await db.end(); }
  await page.goto(base);
  await expect(page.getByRole("link", { name: "Đơn vị đã sửa", exact: true }).first()).toBeVisible();
});
test("mã trùng không phân biệt hoa thường và ràng buộc khi ghi đồng thời", async ({ page }) => {
  await login(page);
  const code = organizationCode();
  const db = testDb();
  try {
    const results = await Promise.allSettled([1, 2].map(() => db.query("INSERT INTO organizations(id,code,name,type) VALUES(gen_random_uuid(),$1,'Trùng mã','school')", [code])));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
  } finally { await db.end(); }
  await page.goto(`${base}/new`);
  await fill(page, code.toLowerCase());
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await expect(page.getByRole("alert", { name: "Lỗi hồ sơ" })).toHaveText("Mã đơn vị đã tồn tại.");
});
test("server từ chối tên chỉ có khoảng trắng khi bỏ ràng buộc form", async ({ page }) => {
  await login(page);
  await page.goto(`${base}/new`);
  const code = organizationCode();
  await fill(page, code, "   ");
  await page.locator("form").evaluate((form: HTMLFormElement) => { form.noValidate = true; });
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await expect(page.getByRole("alert", { name: "Lỗi hồ sơ" })).toContainText("Dữ liệu không hợp lệ");
  const db = testDb();
  try { expect((await db.query("SELECT id FROM organizations WHERE code=$1", [code])).rowCount).toBe(0); } finally { await db.end(); }
});
test("khách và vai trò thiếu quyền không mở được trang quản lý", async ({ page }) => {
  for (const path of [base, `${base}/new`, `${base}/00000000-0000-0000-0000-000000000000`]) {
    await page.goto(path); await expect(page).toHaveURL(/\/login$/);
  }
  for (const role of ["teacher", "expert"]) {
    await login(page, role);
    for (const path of [base, `${base}/new`, `${base}/00000000-0000-0000-0000-000000000000`]) {
      await page.goto(path); await expect(page.getByRole("heading", { name: "Không có quyền truy cập" })).toBeVisible();
    }
    await page.goto("/staff"); await page.getByRole("button", { name: "Đăng xuất" }).click(); await expect(page).toHaveURL(/\/login$/);
  }
});
test("ID sai và hồ sơ không tồn tại không làm lỗi server", async ({ page }) => {
  await login(page);
  for (const id of ["bad-id", "00000000-0000-0000-0000-000000000000"]) {
    await page.goto(`${base}/${id}`);
    await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
  }
});
test("kiểm tra trường bắt buộc, độ dài và loại đơn vị giả phía server", () => {
  for (const patch of [{ code: "" }, { code: " " }, { name: "" }, { name: " " }, { code: "x".repeat(41) }, { name: "x".repeat(201) }, { address: "x".repeat(501) }, { type: "admin" }]) {
    const form = new FormData();
    for (const [key, value] of Object.entries({ code: "SCHOOL", name: "Trường", type: "school", address: "", ...patch })) form.set(key, value);
    expect(validateOrganization(form)).toBeNull();
  }
});

test("gửi lại thao tác ghi bằng teacher/expert/khách bị chặn phía server", async ({ page, browser }) => {
  await login(page);
  await page.goto(`${base}/new`);
  const code = organizationCode();
  await fill(page, code);
  const requestPromise = page.waitForRequest((req) => req.method() === "POST" && req.url().includes(`${base}/new`));
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  const original = await requestPromise;
  await expect(page.getByRole("status")).toBeVisible();
  const headers = original.headers();
  for (const role of ["teacher", "expert", "guest"]) {
    const context = await browser.newContext();
    try {
      const other = await context.newPage();
      if (role !== "guest") await login(other, role);
      const response = await context.request.post(original.url(), {
        headers: { "content-type": headers["content-type"], "next-action": headers["next-action"], origin: new URL(original.url()).origin },
        data: original.postDataBuffer()!, maxRedirects: 0,
      });
      const body = await response.text();
      if (role === "guest") expect(response.headers()["x-action-redirect"] || response.headers().location || body).toContain("/login");
      else expect(body).toContain("Không có quyền quản lý tổ chức");
    } finally { await context.close(); }
  }
  const db = testDb();
  try { expect((await db.query("SELECT id FROM organizations WHERE code=$1", [code])).rowCount).toBe(1); } finally { await db.end(); }
});
