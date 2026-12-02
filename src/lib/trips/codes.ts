import { createHmac, randomBytes } from "node:crypto";

const JOIN_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const JOIN_CODE_LENGTH = 8;

export function generateTripJoinCode(): string {
  const random = randomBytes(JOIN_CODE_LENGTH);
  let code = "";

  for (const byte of random) {
    code += JOIN_CODE_ALPHABET[byte % JOIN_CODE_ALPHABET.length];
  }

  return code;
}

export function hashTripJoinCode(code: string, secret = process.env.TRIP_JOIN_CODE_SECRET): string {
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("TRIP_JOIN_CODE_SECRET phải có ít nhất 32 byte.");
  }

  const normalizedCode = code.trim().toUpperCase();
  if (!new RegExp(`^[${JOIN_CODE_ALPHABET}]{${JOIN_CODE_LENGTH}}$`).test(normalizedCode)) {
    throw new Error("Mã tham gia không hợp lệ.");
  }

  return createHmac("sha256", secret).update(normalizedCode, "utf8").digest("hex");
}
