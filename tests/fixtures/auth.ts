import { scryptSync } from "node:crypto";
// Chỉ dành cho server kiểm thử do Playwright khởi động.
export const testPassword = "M2-test-only-password";
const salt = "0123456789abcdef0123456789abcdef";
export const testOrganizationId = "00000000-0000-4000-8000-000000000001";
export const testAccounts = [
  { email: "admin@example.test", name: "Quản trị kiểm thử", role: "admin" },
  { email: "teacher@example.test", name: "Giáo viên kiểm thử", role: "teacher", organizationId: testOrganizationId },
  { email: "expert@example.test", name: "Chuyên gia kiểm thử", role: "expert", organizationId: testOrganizationId },
].map((account) => ({ ...account, passwordHash: `${salt}:${scryptSync(testPassword, salt, 64).toString("hex")}` }));
