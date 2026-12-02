import { test, expect, type Page } from "@playwright/test";
import { testPassword } from "./fixtures/auth";
import { testDb } from "./fixtures/organizations";

async function login(page: Page, role = "admin") {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(`${role}@example.test`);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(testPassword);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/staff$/);
}

test("admin tải tài liệu .txt, đọc lại nội dung đã lưu trong PostgreSQL", async ({ page }) => {
  await login(page);
  await page.goto("/staff/documents/new");
  await page.locator('input[name="document"]').setInputFiles({ name: "thanh-co.txt", mimeType: "text/plain", buffer: Buffer.from("Tư liệu lịch sử Quảng Trị.", "utf8") });
  await page.getByRole("button", { name: "Tải lên" }).click();
  await expect(page.getByRole("heading", { name: "thanh-co.txt" })).toBeVisible();
  await expect(page.getByLabel("Nội dung tài liệu")).toHaveText("Tư liệu lịch sử Quảng Trị.");
  const pool = testDb();
  try {
    const result = await pool.query("SELECT filename,content,uploaded_by FROM documents WHERE filename='thanh-co.txt' ORDER BY created_at DESC LIMIT 1");
    expect(result.rows[0]).toEqual({ filename: "thanh-co.txt", content: "Tư liệu lịch sử Quảng Trị.", uploaded_by: "admin@example.test" });
  } finally { await pool.end(); }
});

test("từ chối tệp sai định dạng, rỗng hoặc quá 1 MB", async ({ page }) => {
  await login(page);
  await page.goto("/staff/documents/new");
  const input = page.locator('input[name="document"]');
  for (const file of [
    { name: "anh.pdf", mimeType: "application/pdf", buffer: Buffer.from("no") },
    { name: "rong.txt", mimeType: "text/plain", buffer: Buffer.alloc(0) },
    { name: "lon.txt", mimeType: "text/plain", buffer: Buffer.alloc(1024 * 1024 + 1, 97) },
  ]) {
    await input.setInputFiles(file);
    await page.getByRole("button", { name: "Tải lên" }).click();
    await expect(page.getByText("Chọn tệp .txt UTF-8 không rỗng, tối đa 1 MB.", { exact: true })).toBeVisible();
    await page.goto("/staff/documents/new");
  }
});

test("teacher, expert và khách không được truy cập tài liệu", async ({ page }) => {
  for (const path of ["/staff/documents", "/staff/documents/new"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  }
  for (const role of ["teacher", "expert"]) {
    await login(page, role);
    for (const path of ["/staff/documents", "/staff/documents/new"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "Không có quyền truy cập" })).toBeVisible();
    }
    await page.goto("/staff");
    await page.getByRole("button", { name: "Đăng xuất" }).click();
  }
});
