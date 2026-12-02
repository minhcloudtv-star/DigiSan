import { randomUUID } from "node:crypto";
import { getDb } from "../db";

export type HeritageDocument = { id: string; filename: string; content: string; uploadedBy: string; createdAt: Date; organizationId: string | null; title: string | null; sourceUrl: string | null };

export async function listDocuments(organizationId?: string): Promise<Omit<HeritageDocument, "content">[]> {
  return (await getDb().query<Omit<HeritageDocument, "content">>(
    'SELECT id, filename, uploaded_by AS "uploadedBy", created_at AS "createdAt", organization_id AS "organizationId", title, source_url AS "sourceUrl" FROM documents WHERE ($1::uuid IS NULL OR organization_id=$1) ORDER BY created_at DESC, id', [organizationId ?? null],
  )).rows;
}

export async function findDocument(id: string, organizationId?: string): Promise<HeritageDocument | null> {
  return (await getDb().query<HeritageDocument>(
    'SELECT id, filename, content, uploaded_by AS "uploadedBy", created_at AS "createdAt", organization_id AS "organizationId", title, source_url AS "sourceUrl" FROM documents WHERE id=$1 AND ($2::uuid IS NULL OR organization_id=$2)', [id, organizationId ?? null],
  )).rows[0] ?? null;
}

export async function saveDocument(filename: string, content: string, uploadedBy: string): Promise<string> {
  const id = randomUUID();
  await getDb().query("INSERT INTO documents(id,filename,content,uploaded_by) VALUES($1,$2,$3,$4)", [id, filename, content, uploadedBy]);
  return id;
}
