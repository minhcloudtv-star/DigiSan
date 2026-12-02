import { randomUUID } from "node:crypto";
import { getDb } from "../db";

export type HeritageDocument = { id: string; filename: string; content: string; uploadedBy: string; createdAt: Date };

export async function listDocuments(): Promise<Omit<HeritageDocument, "content">[]> {
  return (await getDb().query<Omit<HeritageDocument, "content">>(
    'SELECT id, filename, uploaded_by AS "uploadedBy", created_at AS "createdAt" FROM documents ORDER BY created_at DESC, id',
  )).rows;
}

export async function findDocument(id: string): Promise<HeritageDocument | null> {
  return (await getDb().query<HeritageDocument>(
    'SELECT id, filename, content, uploaded_by AS "uploadedBy", created_at AS "createdAt" FROM documents WHERE id=$1', [id],
  )).rows[0] ?? null;
}

export async function saveDocument(filename: string, content: string, uploadedBy: string): Promise<string> {
  const id = randomUUID();
  await getDb().query("INSERT INTO documents(id,filename,content,uploaded_by) VALUES($1,$2,$3,$4)", [id, filename, content, uploadedBy]);
  return id;
}
