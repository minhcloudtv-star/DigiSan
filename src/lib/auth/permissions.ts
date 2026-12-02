export const roles = ["admin", "teacher", "expert"] as const;
export type Role = (typeof roles)[number];
export const roleLabels: Record<Role, string> = { admin: "Quản trị", teacher: "Giáo viên", expert: "Chuyên gia" };
export function canAccessAdmin(role: Role) { return role === "admin"; }
export function canManageOrganizations(role: Role) { return role === "admin"; }
export function canManageScripts(role: Role) { return roles.includes(role); }
