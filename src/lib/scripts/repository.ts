import { randomUUID } from "node:crypto";
import { getDb } from "../db";
import type { DraftOutput } from "./schema";
import type { Role } from "../auth/permissions";

export type ScriptDraft = { id: string; organizationId: string; title: string; content: DraftOutput; provider: string; model: string; createdBy: string; createdAt: Date; sourceTitles: string[] };

export async function listSourceDocuments(organizationId: string) {
  return (await getDb().query<{ id: string; title: string; sourceUrl: string; content: string }>(
    'SELECT id, COALESCE(title, filename) AS title, COALESCE(source_url, \'\') AS "sourceUrl", content FROM documents WHERE organization_id=$1 ORDER BY created_at DESC', [organizationId],
  )).rows;
}

export async function findSourceDocuments(organizationId: string, ids: string[]) {
  return (await getDb().query<{ id: string; title: string; url: string; content: string }>(
    'SELECT id, COALESCE(title, filename) AS title, COALESCE(source_url, \'\') AS url, content FROM documents WHERE organization_id=$1 AND id=ANY($2::uuid[])', [organizationId, ids],
  )).rows;
}

export async function listDrafts(organizationId?: string): Promise<ScriptDraft[]> {
  return (await getDb().query<ScriptDraft>(
    `SELECT d.id,d.organization_id AS "organizationId",d.title,d.content,d.provider,d.model,d.created_by AS "createdBy",d.created_at AS "createdAt",
      COALESCE(array_agg(src.title ORDER BY src.title,src.id) FILTER (WHERE src.title IS NOT NULL), '{}') AS "sourceTitles"
     FROM script_drafts d LEFT JOIN script_draft_sources ds ON ds.draft_id=d.id
     LEFT JOIN documents src ON src.id=ds.document_id WHERE ($1::uuid IS NULL OR d.organization_id=$1)
     GROUP BY d.id ORDER BY d.created_at DESC`, [organizationId ?? null],
  )).rows;
}

export async function findDraft(id: string, organizationId?: string): Promise<ScriptDraft | null> {
  return (await getDb().query<ScriptDraft>(
    `SELECT d.id,d.organization_id AS "organizationId",d.title,d.content,d.provider,d.model,d.created_by AS "createdBy",d.created_at AS "createdAt",
      COALESCE(array_agg(src.title ORDER BY src.title,src.id) FILTER (WHERE src.title IS NOT NULL), '{}') AS "sourceTitles"
     FROM script_drafts d LEFT JOIN script_draft_sources ds ON ds.draft_id=d.id
     LEFT JOIN documents src ON src.id=ds.document_id WHERE d.id=$1 AND ($2::uuid IS NULL OR d.organization_id=$2)
     GROUP BY d.id`, [id, organizationId ?? null],
  )).rows[0] ?? null;
}

export function isScriptId(id: string) { return /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id); }

export async function saveDraft(data: { organizationId: string; content: DraftOutput; provider: string; model: string; createdBy: string; inputTokens: number; outputTokens: number; costUsd: number; sourceIds: string[] }) {
  const db = getDb();
  const client = await db.connect();
  const id = randomUUID();
  try {
    await client.query("BEGIN");
    await client.query("INSERT INTO script_drafts(id,organization_id,title,content,provider,model,created_by,input_tokens,output_tokens,cost_usd) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)", [id,data.organizationId,data.content.title,JSON.stringify(data.content),data.provider,data.model,data.createdBy,data.inputTokens,data.outputTokens,data.costUsd]);
    for (const sourceId of data.sourceIds) await client.query("INSERT INTO script_draft_sources(draft_id,document_id) VALUES($1,$2)", [id,sourceId]);
    await client.query("COMMIT");
    return id;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
}

export async function assignLegacyDocument(documentId: string, organizationId: string, title: string, sourceUrl: string) {
  const result = await getDb().query("UPDATE documents SET organization_id=$1,title=$2,source_url=$3 WHERE id=$4 AND organization_id IS NULL RETURNING id", [organizationId,title,sourceUrl,documentId]);
  return result.rowCount === 1;
}

export async function saveSourceArticle(organizationId: string, article: { title: string; url: string; content: string }, uploadedBy: string) {
  const id = randomUUID();
  await getDb().query("INSERT INTO documents(id,filename,content,uploaded_by,organization_id,title,source_url) VALUES($1,$2,$3,$4,$5,$2,$6)", [id, article.title, article.content, uploadedBy, organizationId, article.url]);
  return id;
}

export function accountOrganizationId(account: { role: Role; organizationId: string | null }, requested?: string): string | null {
  if (account.role === "admin") return requested ?? null;
  return account.organizationId;
}
