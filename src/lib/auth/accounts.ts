import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { roles, type Role } from "./permissions";

const derive = promisify(scrypt);
export type Account = { email: string; name: string; role: Role; passwordHash: string; organizationId: string | null; teacherId: string | null };
export function getAccounts(): Account[] {
  const data: unknown = JSON.parse(process.env.AUTH_ACCOUNTS || "[]");
  if (!Array.isArray(data)) throw new Error("AUTH_ACCOUNTS phải là mảng.");
  const seen = new Set<string>();
  return data.map((item) => {
    if (!item || typeof item.email !== "string" || !item.email.includes("@") ||
        typeof item.name !== "string" || !item.name.trim() || !roles.includes(item.role) ||
        typeof item.passwordHash !== "string" || !/^[a-f0-9]{32}:[a-f0-9]{128}$/.test(item.passwordHash) ||
        (item.organizationId !== undefined && (typeof item.organizationId !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(item.organizationId))) ||
        (item.teacherId !== undefined && (typeof item.teacherId !== "string" || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(item.teacherId)))) {
      throw new Error("Cấu hình tài khoản không hợp lệ.");
    }
    const email = item.email.trim().toLowerCase();
    if (seen.has(email)) throw new Error("Email tài khoản bị trùng.");
    seen.add(email);
    if (item.teacherId !== undefined && item.role !== "teacher") throw new Error("Chỉ tài khoản giáo viên mới được cấu hình teacherId.");
    return { email, name: item.name, role: item.role, passwordHash: item.passwordHash, organizationId: item.organizationId ?? null, teacherId: item.teacherId ?? null };
  });
}
export async function authenticate(email: string, password: string) {
  const account = getAccounts().find((a) => a.email === email.trim().toLowerCase());
  const hash = account?.passwordHash || `${"0".repeat(32)}:${"0".repeat(128)}`;
  const [salt, expected] = hash.split(":");
  const actual = await derive(password, salt, 64) as Buffer;
  return timingSafeEqual(actual, Buffer.from(expected, "hex")) && account ? account : null;
}
