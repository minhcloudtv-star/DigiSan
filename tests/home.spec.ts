import { test, expect } from "@playwright/test";

test("trang chủ giới thiệu nền tảng và địa điểm thí điểm", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("AI HERITAGE – Học cùng di sản");
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await expect(page.getByRole("heading", { name: "Học cùng di sản", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Thí điểm tại Thành cổ Quảng Trị" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
