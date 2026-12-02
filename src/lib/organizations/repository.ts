import { randomUUID } from "node:crypto";
import { getDb } from "../db";
import { isOrganizationId, type OrganizationInput } from "./validation";
export type Organization = OrganizationInput & { id: string };
export async function listOrganizations(): Promise<Organization[]> {
  return (await getDb().query<Organization>("SELECT id, code, name, type, address FROM organizations ORDER BY name, id")).rows;
}
export async function findOrganization(id: string): Promise<Organization | null> {
  if (!isOrganizationId(id)) return null;
  return (await getDb().query<Organization>("SELECT id, code, name, type, address FROM organizations WHERE id=$1", [id])).rows[0] ?? null;
}
export async function saveOrganization(data: OrganizationInput, id?: string) {
  const values = [data.code, data.name, data.type, data.address, id ?? randomUUID()];
  const result = await getDb().query<{ id: string }>(id
    ? "UPDATE organizations SET code=$1, name=$2, type=$3, address=$4 WHERE id=$5 RETURNING id"
    : "INSERT INTO organizations(code,name,type,address,id) VALUES($1,$2,$3,$4,$5) RETURNING id", values);
  return result.rows[0]?.id ?? null;
}
