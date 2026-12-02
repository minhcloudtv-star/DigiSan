import { test, expect, type Page } from "@playwright/test";
import { testAccounts, testPassword } from "./fixtures/auth";
import { createSession, readSession, revokeSession, SESSION_SECONDS } from "../src/lib/auth/session-store";

async function signIn(page: Page, email: string, password = testPassword) {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
}
for (const account of testAccounts) {
  test(`đăng nhập và quyền ${account.role}`, async ({ page, context }) => {
    await signIn(page, account.email);
    await expect(page).toHaveURL(/\/staff$/);
    await expect(page.getByText(account.name, { exact: false })).toBeVisible();
    const cookie = (await context.cookies()).find((c) => c.name === "heritage_session")!;
    expect(cookie.httpOnly).toBe(true);
    expect(cookie.secure).toBe(process.env.M2_TEST_PRODUCTION === "1");
    expect(cookie.sameSite).toBe("Lax");
    expect(cookie.path).toBe("/");
    expect(cookie.expires - Date.now() / 1000).toBeGreaterThan(SESSION_SECONDS - 60);
    await page.reload();
    await expect(page).toHaveURL(/\/staff$/);
    await page.goto("/staff/admin");
    await expect(page.getByRole("heading", { name: account.role === "admin" ? "Khu vực quản trị" : "Không có quyền truy cập", exact: true })).toBeVisible();
    await page.goto("/staff");
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await context.addCookies([cookie]);
    await page.goto("/staff");
    await expect(page).toHaveURL(/\/login$/);
  });
}
test("sai mật khẩu và email không tồn tại đều bị từ chối", async ({ page, context }) => {
  for (const email of ["teacher@example.test", "unknown@example.test"]) {
    await signIn(page, email, "wrong-password");
    await expect(page.getByRole("alert", { name: "Lỗi đăng nhập" })).toHaveText("Email hoặc mật khẩu không hợp lệ.");
    expect((await context.cookies()).some((c) => c.name === "heritage_session")).toBe(false);
  }
});
test("thiếu dữ liệu không gửi được form", async ({ page, context }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.locator("form").evaluate((form: HTMLFormElement) => form.checkValidity())).toBe(false);
  expect((await context.cookies()).some((c) => c.name === "heritage_session")).toBe(false);
});
test("chặn khách và token giả khi mở trực tiếp URL", async ({ page, context }) => {
  for (const url of ["/staff", "/staff/admin"]) {
    await page.goto(url);
    await expect(page).toHaveURL(/\/login$/);
  }
  await context.addCookies([{ name: "heritage_session", value: "f".repeat(64), url: "http://127.0.0.1:3100" }]);
  await page.goto("/staff/admin");
  await expect(page).toHaveURL(/\/login$/);
});
test("phiên hết hạn sau 8 giờ và bị thu hồi phía server", () => {
  const now = 1000000;
  const token = createSession({ email: "teacher@example.test" }, now);
  expect(readSession(token, now + SESSION_SECONDS * 1000 - 1)?.email).toBe("teacher@example.test");
  expect(readSession(token, now + SESSION_SECONDS * 1000)).toBeNull();
  const second = createSession({ email: "teacher@example.test" });
  revokeSession(second);
  expect(readSession(second)).toBeNull();
  expect(readSession("invalid")).toBeNull();
});
