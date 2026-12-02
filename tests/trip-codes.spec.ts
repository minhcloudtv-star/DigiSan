import { test, expect } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { generateTripJoinCode, hashTripJoinCode } from "../src/lib/trips/codes";

const testSecret = randomBytes(32).toString("hex");

test("trip join codes use the approved unambiguous alphabet and eight characters", () => {
  const code = generateTripJoinCode();

  expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);
});

test("trip join code hashes are stable, normalized, and keyed", () => {
  const digest = hashTripJoinCode(" abcd2345 ", testSecret);

  expect(digest).toMatch(/^[a-f0-9]{64}$/);
  expect(hashTripJoinCode("ABCD2345", testSecret)).toBe(digest);
  expect(hashTripJoinCode("ABCD2345", `${testSecret}!`)).not.toBe(digest);
});

test("trip join code hashing rejects invalid codes and missing short secrets", () => {
  expect(() => hashTripJoinCode("abc-2345", testSecret)).toThrow("Mã tham gia không hợp lệ");
  expect(() => hashTripJoinCode("ABCD2345", "short-secret")).toThrow("ít nhất 32 byte");
});
