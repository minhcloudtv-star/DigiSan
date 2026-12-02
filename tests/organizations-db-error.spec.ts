import { test, expect } from "@playwright/test";
import { testPassword } from "./fixtures/auth";
test("DB không khả dụng: báo lỗi khi tải và lưu, không báo thành công", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("admin@example.test");
  await page.getByLabel("Mật khẩu", { exact: true }).fill(testPassword);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/staff$/);
  await page.goto("/staff/organizations");
  await expect(page.getByRole("alert", { name: "Lỗi dữ liệu" })).toContainText("Không thể tải hồ sơ");
  await page.goto("/staff/organizations/new");
  await page.getByLabel("Mã đơn vị", { exact: true }).fill("DB_FAILURE_TEST");
  await page.getByLabel("Tên đơn vị", { exact: true }).fill("DB không khả dụng");
  await page.getByRole("button", { name: "Lưu hồ sơ" }).click();
  await expect(page.getByRole("alert", { name: "Lỗi hồ sơ" })).toContainText("Không thể lưu hồ sơ");
  await expect(page.getByText("Đã lưu hồ sơ.", { exact: true })).toHaveCount(0);
});
