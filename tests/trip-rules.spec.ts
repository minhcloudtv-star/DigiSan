import { test, expect } from "@playwright/test";
import { canTransitionTripStatus, validateTripFields, validateTripGroupName } from "../src/lib/trips/schema";

test("trip status rules accept only the planned lifecycle transitions", () => {
  expect(canTransitionTripStatus("draft", "planned")).toBe(true);
  expect(canTransitionTripStatus("planned", "in_progress")).toBe(true);
  expect(canTransitionTripStatus("in_progress", "completed")).toBe(true);
  expect(canTransitionTripStatus("completed", "planned")).toBe(false);
  expect(canTransitionTripStatus("draft", "in_progress")).toBe(false);
});

test("trip fields reject blank names, invalid capacities, and invalid dates", () => {
  expect(validateTripFields({ name: "  Bảo tàng  ", maxGroupSize: 6, scheduledAt: "" }).name).toBe("Bảo tàng");
  expect(() => validateTripFields({ name: " ", maxGroupSize: 6, scheduledAt: "" })).toThrow("Tên chuyến đi");
  expect(() => validateTripFields({ name: "Đi thực địa", maxGroupSize: 0, scheduledAt: "" })).toThrow("Sức chứa");
  expect(() => validateTripFields({ name: "Đi thực địa", maxGroupSize: 6, scheduledAt: "not-a-date" })).toThrow("Thời gian");
});

test("group names are trimmed and required", () => {
  expect(validateTripGroupName("  Nhóm 1 ")).toBe("Nhóm 1");
  expect(() => validateTripGroupName("  ")).toThrow("Tên nhóm");
});
