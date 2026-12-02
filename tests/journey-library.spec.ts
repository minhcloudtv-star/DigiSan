import { test, expect } from "@playwright/test";
import { checkPosition } from "../src/lib/learning/gps";
test("thư viện có 12 tuyến và bản đồ đổi ảnh theo chặng", async ({ page }) => {
  await page.goto("/journeys");
  await expect(page.locator(".route-list a")).toHaveCount(12);
  await page.locator(".route-list a").first().click();
  await expect(
    page.getByRole("heading", { name: "Cổng Thành cổ" }),
  ).toBeVisible();
  const previous = await page.locator(".map-bg").getAttribute("src");
  await page.getByRole("link", { name: "Chặng 2: Bảo tàng Thành cổ" }).click();
  await expect(page.locator(".map-bg")).not.toHaveAttribute("src", previous!);
  await expect(
    page.getByRole("heading", { name: "Bảo tàng Thành cổ" }),
  ).toBeVisible();
});
test("GPS kiểm tra bán kính, sai số và độ mới của bản đo", () => {
  const point = { latitude: 16, longitude: 107, radius: 40 };
  const now = Date.now(),
    fix = { ...point, accuracy: 8, timestamp: now };
  expect(checkPosition(point, fix, now)).toBeNull();
  for (const changed of [
    { longitude: 108 },
    { accuracy: 60 },
    { timestamp: now - 61000 },
    { latitude: NaN },
  ])
    expect(checkPosition(point, { ...fix, ...changed }, now)).not.toBeNull();
});

test("giới hạn năm lần thử mã sai trên một thiết bị", async ({ page }) => {
  await page.goto("/join");
  for (let i = 0; i < 6; i++) {
    await page.getByLabel("Mã chuyến đi").fill("AAAAAAAA");
    await page.getByRole("button", { name: "Tìm chuyến đi" }).click();
    await expect(page.locator("main [role=alert]")).toHaveText(
      i < 5
        ? "Mã không hợp lệ hoặc chuyến đi đã đóng."
        : "Đã thử quá nhiều lần. Vui lòng thử lại sau 10 phút.",
    );
    if (i < 5) await page.goto("/join");
  }
});
