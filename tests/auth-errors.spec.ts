import { test, expect } from "@playwright/test";
import { testPassword } from "./fixtures/auth";

test("server từ chối dữ liệu trống dù bỏ kiểm tra của trình duyệt", async ({ page, context }) => {
  for (const [email, password] of [["", ""], ["teacher@example.test", ""], ["", testPassword], ["   ", testPassword]]) {
    await page.goto("/login");
    await page.locator('input[name="email"]').fill(email);
    await page.locator('input[name="password"]').fill(password);
    await page.locator("form").evaluate((form: HTMLFormElement) => { form.noValidate = true; });
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page.getByRole("alert", { name: "Lỗi đăng nhập" })).toHaveText("Email hoặc mật khẩu không hợp lệ.");
    expect((await context.cookies()).some((c) => c.name === "heritage_session")).toBe(false);
  }
});

test("email sai định dạng bị trình duyệt chặn", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill("khong-phai-email");
  await page.getByLabel("Mật khẩu", { exact: true }).fill(testPassword);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  expect(await page.locator('input[name="email"]').evaluate((input: HTMLInputElement) => input.validity.typeMismatch)).toBe(true);
  await expect(page).toHaveURL(/\/login$/);
});

test("sửa thông tin sau lỗi, mở login khi đã đăng nhập, quay lại sau đăng xuất", async ({ page, context }) => {
  await page.goto("/staff/admin");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Email", { exact: true }).fill("teacher@example.test");
  await page.getByLabel("Mật khẩu", { exact: true }).fill("wrong");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page.getByRole("alert", { name: "Lỗi đăng nhập" })).toBeVisible();
  await page.getByLabel("Email", { exact: true }).fill("teacher@example.test");
  await page.getByLabel("Mật khẩu", { exact: true }).fill(testPassword);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/staff$/);
  await page.goto("/login");
  await expect(page).toHaveURL(/\/staff$/);
  const otherTab = await context.newPage();
  await otherTab.goto("/staff");
  await expect(otherTab.getByRole("button", { name: "Đăng xuất" })).toBeVisible();
  await page.getByRole("button", { name: "Đăng xuất" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goBack();
  await page.reload();
  await expect(page).toHaveURL(/\/login$/);
  await otherTab.reload();
  await expect(otherTab).toHaveURL(/\/login$/);
  await page.goto("/staff/admin");
  await expect(page).toHaveURL(/\/login$/);
});
