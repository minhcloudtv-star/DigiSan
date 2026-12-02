import { createHash, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { getDb } from "@/lib/db";
import { getAccounts } from "@/lib/auth/accounts";
import type { Role } from "@/lib/auth/permissions";
import type { DraftOutput } from "./schema";
import { isScriptId } from "./repository";

export const expertReviewStatuses = ["awaiting_assignment", "pending_expert_review", "expert_approved", "changes_requested", "rejected", "pending_teacher_review", "fully_approved"] as const;
export type ExpertReviewStatus = (typeof expertReviewStatuses)[number];
export type ExpertReviewOutcome = "approved" | "changes_requested" | "rejected";
export type ReviewAccount = { email: string; name: string; role: Role; organizationId: string | null };
export type ReviewSource = { id: string; title: string; url: string; content: string };
export type ReviewEvent = { id: string; stage: "expert" | "teacher"; historyRevision: number; historyHash: string; activityHash: string | null; reviewerEmail: string; reviewerName: string; outcome: ExpertReviewOutcome; comment: string; createdAt: Date };
export class ScriptReviewError extends Error {}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? "null";
}

function digest(value: unknown) { return createHash("sha256").update(stableStringify(value), "utf8").digest("hex"); }

export function calculateHistoryHash(content: DraftOutput, sources: ReviewSource[]) {
  return digest({
    title: content.title,
    synopsis: content.synopsis,
    story: content.story,
    ...(content.extensions.journeyId ? { journeyId: content.extensions.journeyId } : {}),
    claims: content.tasks.map((task) => ({ sourceIds: [...task.sourceIds].sort(), unverifiedClaims: task.unverifiedClaims })),
    sources: [...sources].sort((a, b) => a.id.localeCompare(b.id)),
  });
}

export function calculateActivityHash(content: DraftOutput) {
  return digest(content.tasks.map((task) => ({ title: task.title, content: task.content, question: task.question, hints: task.hints })));
}

export function isScriptReadyForTrip(input: {
  currentHistoryHash: string;
  expertApprovedHistoryHash: string | null;
  currentActivityHash: string;
  teacherApprovedHistoryHash: string | null;
  teacherApprovedActivityHash: string | null;
}) {
  return input.expertApprovedHistoryHash === input.currentHistoryHash &&
    input.teacherApprovedHistoryHash === input.currentHistoryHash &&
    input.teacherApprovedActivityHash === input.currentActivityHash;
}

export async function isDraftReadyForTrip(draftId: string, client?: PoolClient): Promise<boolean> {
  if (!isScriptId(draftId)) return false;
  const queryable = client ?? getDb();
  const draftResult = await queryable.query<{ content: DraftOutput; reviewStatus: ExpertReviewStatus; historyRevision: number }>(
    `SELECT content, review_status AS "reviewStatus", history_revision AS "historyRevision"
     FROM script_drafts WHERE id=$1${client ? " FOR SHARE" : ""}`, [draftId],
  );
  const draft = draftResult.rows[0];
  if (!draft || draft.reviewStatus !== "fully_approved") return false;
  const sources = (await queryable.query<ReviewSource>(
    `SELECT doc.id, COALESCE(doc.title, doc.filename) AS title, COALESCE(doc.source_url, '') AS url, doc.content
     FROM script_draft_sources link JOIN documents doc ON doc.id=link.document_id
     WHERE link.draft_id=$1 ORDER BY doc.id`, [draftId],
  )).rows;
  const events = (await queryable.query<Pick<ReviewEvent, "stage" | "historyRevision" | "historyHash" | "activityHash" | "outcome">>(
    `SELECT stage, history_revision AS "historyRevision", history_hash AS "historyHash",
      activity_hash AS "activityHash", outcome
     FROM script_review_events WHERE draft_id=$1 AND stage IN ('expert','teacher')
     ORDER BY created_at DESC, id DESC`, [draftId],
  )).rows;
  const latestExpert = events.find((event) => event.stage === "expert");
  const latestTeacher = events.find((event) => event.stage === "teacher");
  return isScriptReadyForTrip({
    currentHistoryHash: calculateHistoryHash(draft.content, sources),
    expertApprovedHistoryHash: latestExpert?.outcome === "approved" && latestExpert.historyRevision === draft.historyRevision ? latestExpert.historyHash : null,
    currentActivityHash: calculateActivityHash(draft.content),
    teacherApprovedHistoryHash: latestTeacher?.historyRevision === draft.historyRevision ? latestTeacher.historyHash : null,
    teacherApprovedActivityHash: latestTeacher?.historyRevision === draft.historyRevision ? latestTeacher.activityHash : null,
  });
}

type DraftRow = { id: string; organizationId: string; title: string; content: DraftOutput; reviewStatus: ExpertReviewStatus; assignedReviewerEmail: string | null; assignedReviewerName: string | null; historyRevision: number };

async function loadDraftForUpdate(client: PoolClient, draftId: string): Promise<DraftRow | null> {
  const result = await client.query<DraftRow>(
    `SELECT id, organization_id AS "organizationId", title, content, review_status AS "reviewStatus",
      assigned_reviewer_email AS "assignedReviewerEmail", assigned_reviewer_name AS "assignedReviewerName",
      history_revision AS "historyRevision"
     FROM script_drafts WHERE id=$1 FOR UPDATE`, [draftId],
  );
  return result.rows[0] ?? null;
}

async function loadSources(client: PoolClient, draftId: string): Promise<ReviewSource[]> {
  return (await client.query<ReviewSource>(
    `SELECT doc.id, COALESCE(doc.title, doc.filename) AS title, COALESCE(doc.source_url, '') AS url, doc.content
     FROM script_draft_sources link JOIN documents doc ON doc.id=link.document_id
     WHERE link.draft_id=$1 ORDER BY doc.id FOR SHARE OF doc`, [draftId],
  )).rows;
}

async function loadEvents(client: PoolClient, draftId: string): Promise<ReviewEvent[]> {
  return (await client.query<ReviewEvent>(
    `SELECT id, stage, history_revision AS "historyRevision", history_hash AS "historyHash", activity_hash AS "activityHash",
      reviewer_email AS "reviewerEmail", reviewer_name AS "reviewerName", outcome, comment, created_at AS "createdAt"
     FROM script_review_events WHERE draft_id=$1 ORDER BY created_at, id`, [draftId],
  )).rows;
}

export async function listTeacherReviewDrafts(account: ReviewAccount & { teacherId?: string | null }) {
  if (account.role !== "teacher" || !account.teacherId || !account.organizationId) throw new ScriptReviewError("Tài khoản chưa được gắn hồ sơ giáo viên.");
  const teacher = await getDb().query("SELECT 1 FROM teachers WHERE id=$1 AND organization_id=$2", [account.teacherId, account.organizationId]);
  if (!teacher.rowCount) throw new ScriptReviewError("Hồ sơ giáo viên không thuộc tổ chức của tài khoản.");
  return (await getDb().query<DraftRow & { createdAt: Date; sourceTitles: string[] }>(
    `SELECT d.id, d.organization_id AS "organizationId", d.title, d.content, d.review_status AS "reviewStatus",
      d.assigned_reviewer_email AS "assignedReviewerEmail", d.assigned_reviewer_name AS "assignedReviewerName",
      d.history_revision AS "historyRevision", d.created_at AS "createdAt",
      COALESCE(array_agg(doc.title) FILTER (WHERE doc.title IS NOT NULL), '{}') AS "sourceTitles"
     FROM script_drafts d LEFT JOIN script_draft_sources link ON link.draft_id=d.id
     LEFT JOIN documents doc ON doc.id=link.document_id
     WHERE d.organization_id=$1 AND d.review_status IN ('expert_approved','pending_teacher_review','fully_approved')
     GROUP BY d.id ORDER BY d.created_at DESC`, [account.organizationId],
  )).rows;
}

async function validateTeacherIdentity(client: PoolClient, account: ReviewAccount & { teacherId?: string | null }, organizationId: string) {
  if (account.role !== "teacher" || !account.teacherId || account.organizationId !== organizationId) throw new ScriptReviewError("Không có quyền duyệt hoạt động cho kịch bản này.");
  const result = await client.query("SELECT 1 FROM teachers WHERE id=$1 AND organization_id=$2 FOR SHARE", [account.teacherId, organizationId]);
  if (!result.rowCount) throw new ScriptReviewError("Hồ sơ giáo viên không thuộc tổ chức của kịch bản.");
}

export async function getTeacherReviewBundle(draftId: string, account: ReviewAccount & { teacherId?: string | null }) {
  if (account.role !== "teacher" || !account.teacherId || !account.organizationId) throw new ScriptReviewError("Tài khoản chưa được gắn hồ sơ giáo viên.");
  const client = await getDb().connect();
  try {
    await client.query("BEGIN");
    const draft = await loadDraftForUpdate(client, draftId);
    if (!draft || draft.organizationId !== account.organizationId) { await client.query("ROLLBACK"); return null; }
    await validateTeacherIdentity(client, account, draft.organizationId);
    if (!["expert_approved", "pending_teacher_review", "fully_approved"].includes(draft.reviewStatus)) { await client.query("ROLLBACK"); return null; }
    const sources = await loadSources(client, draftId);
    const events = await loadEvents(client, draftId);
    const expertEvent = [...events].reverse().find((event) => event.stage === "expert" && event.outcome === "approved");
    const historyHash = calculateHistoryHash(draft.content, sources);
    if (!expertEvent || expertEvent.historyRevision !== draft.historyRevision || expertEvent.historyHash !== historyHash) {
      throw new ScriptReviewError("Bước duyệt chuyên gia không còn khớp với nội dung lịch sử hiện tại.");
    }
    await client.query("COMMIT");
    return { draft, sources, events, historyHash, activityHash: calculateActivityHash(draft.content) };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error instanceof ScriptReviewError) throw error;
    throw new ScriptReviewError("Không thể tải kịch bản chờ giáo viên duyệt.");
  } finally { client.release(); }
}

export type ActivityInput = Pick<DraftOutput["tasks"][number], "title" | "content" | "question" | "hints">;
function validActivities(activities: ActivityInput[], expectedCount: number) {
  return activities.length === expectedCount && activities.every((task) =>
    typeof task.title === "string" && !!task.title.trim() && task.title.length <= 200 &&
    typeof task.content === "string" && !!task.content.trim() && task.content.length <= 3000 &&
    typeof task.question === "string" && !!task.question.trim() && task.question.length <= 1000 &&
    Array.isArray(task.hints) && task.hints.length <= 5 && task.hints.every((hint) => typeof hint === "string" && hint.length <= 500));
}

export async function submitTeacherReview(input: {
  draftId: string;
  expectedHistoryHash: string;
  expectedActivityHash: string;
  expectedHistoryRevision: number;
  activities: ActivityInput[];
  actor: ReviewAccount & { teacherId?: string | null };
}) {
  if (!isScriptId(input.draftId) || !/^[a-f0-9]{64}$/.test(input.expectedHistoryHash) || !/^[a-f0-9]{64}$/.test(input.expectedActivityHash) || !Number.isSafeInteger(input.expectedHistoryRevision)) throw new ScriptReviewError("Phiên bản kịch bản không hợp lệ.");
  const client = await getDb().connect();
  try {
    await client.query("BEGIN");
    const draft = await loadDraftForUpdate(client, input.draftId);
    if (!draft) throw new ScriptReviewError("Không tìm thấy kịch bản.");
    await validateTeacherIdentity(client, input.actor, draft.organizationId);
    if (!["expert_approved", "pending_teacher_review", "fully_approved"].includes(draft.reviewStatus)) throw new ScriptReviewError("Kịch bản chưa được chuyên gia duyệt hoặc không còn chờ bước giáo viên.");
    if (draft.historyRevision !== input.expectedHistoryRevision) throw new ScriptReviewError("Phiên bản lịch sử đã đổi. Tải lại kịch bản trước khi gửi duyệt.");
    const sources = await loadSources(client, input.draftId);
    const historyHash = calculateHistoryHash(draft.content, sources);
    const activityHash = calculateActivityHash(draft.content);
    if (historyHash !== input.expectedHistoryHash || activityHash !== input.expectedActivityHash) throw new ScriptReviewError("Nội dung đã đổi. Tải lại bản mới trước khi lưu.");
    const events = await loadEvents(client, input.draftId);
    const expertEvent = [...events].reverse().find((event) => event.stage === "expert" && event.outcome === "approved");
    if (!expertEvent || expertEvent.historyRevision !== draft.historyRevision || expertEvent.historyHash !== historyHash) throw new ScriptReviewError("Bước duyệt chuyên gia không còn hiệu lực.");
    if (!validActivities(input.activities, draft.content.tasks.length)) throw new ScriptReviewError("Một hoặc nhiều trường hoạt động không hợp lệ.");

    const content: DraftOutput = { ...draft.content, tasks: draft.content.tasks.map((task, index) => ({
      ...task,
      title: input.activities[index].title.trim(),
      content: input.activities[index].content.trim(),
      question: input.activities[index].question.trim(),
      hints: input.activities[index].hints.map((hint) => hint.trim()),
    })) };
    const nextActivityHash = calculateActivityHash(content);
    if (draft.reviewStatus !== "pending_teacher_review") {
      await client.query("UPDATE script_drafts SET review_status='pending_teacher_review' WHERE id=$1", [input.draftId]);
    }
    await client.query("UPDATE script_drafts SET content=$2 WHERE id=$1", [input.draftId, JSON.stringify(content)]);
    await client.query(
      `INSERT INTO script_review_events(id,draft_id,stage,history_revision,history_hash,activity_hash,reviewer_teacher_id,reviewer_email,reviewer_name,outcome,comment)
       VALUES($1,$2,'teacher',$3,$4,$5,$6,$7,$8,'approved','')`,
      [randomUUID(), input.draftId, draft.historyRevision, historyHash, nextActivityHash, input.actor.teacherId, input.actor.email, input.actor.name],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error instanceof ScriptReviewError) throw error;
    throw new ScriptReviewError("Không thể lưu kết quả duyệt hoạt động.");
  } finally { client.release(); }
}

export async function listReviewDrafts(account: ReviewAccount) {
  if (account.role !== "admin" && account.role !== "expert") throw new ScriptReviewError("Không có quyền xem hàng chờ duyệt.");
  const params = account.role === "admin" ? [] : [account.email, account.organizationId];
  const where = account.role === "admin"
    ? "TRUE"
    : "d.assigned_reviewer_email=$1 AND d.organization_id=$2 AND d.review_status='pending_expert_review'";
  return (await getDb().query<DraftRow & { createdAt: Date; sourceTitles: string[] }>(
    `SELECT d.id, d.organization_id AS "organizationId", d.title, d.content, d.review_status AS "reviewStatus",
      d.assigned_reviewer_email AS "assignedReviewerEmail", d.assigned_reviewer_name AS "assignedReviewerName",
      d.history_revision AS "historyRevision", d.created_at AS "createdAt",
      COALESCE(array_agg(doc.title) FILTER (WHERE doc.title IS NOT NULL), '{}') AS "sourceTitles"
     FROM script_drafts d LEFT JOIN script_draft_sources link ON link.draft_id=d.id
     LEFT JOIN documents doc ON doc.id=link.document_id
     WHERE ${where}
     GROUP BY d.id ORDER BY d.created_at DESC`, params,
  )).rows;
}

export async function getReviewBundle(draftId: string, account: ReviewAccount) {
  if (account.role !== "admin" && account.role !== "expert") throw new ScriptReviewError("Không có quyền xem nội dung duyệt.");
  const client = await getDb().connect();
  try {
    await client.query("BEGIN");
    const draft = await loadDraftForUpdate(client, draftId);
    if (!draft || (account.role === "expert" && (draft.assignedReviewerEmail !== account.email || draft.organizationId !== account.organizationId))) {
      await client.query("ROLLBACK");
      return null;
    }
    const sources = await loadSources(client, draftId);
    const events = await loadEvents(client, draftId);
    await client.query("COMMIT");
    return { draft, sources, events, historyHash: calculateHistoryHash(draft.content, sources), activityHash: calculateActivityHash(draft.content) };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error instanceof ScriptReviewError) throw error;
    throw new ScriptReviewError("Không thể phân công chuyên gia.");
  } finally { client.release(); }
}

export async function assignExpertReviewer(draftId: string, expertEmail: string, actor: ReviewAccount) {
  if (actor.role !== "admin") throw new ScriptReviewError("Chỉ admin được phân công chuyên gia.");
  const email = expertEmail.trim().toLowerCase();
  const client = await getDb().connect();
  try {
    await client.query("BEGIN");
    const draft = await loadDraftForUpdate(client, draftId);
    if (!draft) throw new ScriptReviewError("Không tìm thấy kịch bản.");
    const expert = getAccounts().find((account) => account.email === email && account.role === "expert" && account.organizationId === draft.organizationId);
    if (!expert) throw new ScriptReviewError("Chuyên gia phải có tài khoản hợp lệ trong cùng tổ chức.");
    if (!(["awaiting_assignment", "pending_expert_review", "expert_approved", "changes_requested", "rejected"] as string[]).includes(draft.reviewStatus)) {
      throw new ScriptReviewError("Trạng thái kịch bản không hợp lệ.");
    }

    const sources = await loadSources(client, draftId);
    const currentHash = calculateHistoryHash(draft.content, sources);
    const events = await loadEvents(client, draftId);
    const lastEvent = events.at(-1);
    let historyRevision = draft.historyRevision;
    if (["expert_approved", "changes_requested", "rejected"].includes(draft.reviewStatus)) {
      if (!lastEvent || lastEvent.historyHash === currentHash) throw new ScriptReviewError("Cần có thay đổi nội dung lịch sử trước khi gửi duyệt lại.");
    }

    if (draft.reviewStatus !== "awaiting_assignment") {
      historyRevision += 1;
      await client.query("UPDATE script_drafts SET review_status='awaiting_assignment', assigned_reviewer_email=NULL, assigned_reviewer_name=NULL, history_revision=$2 WHERE id=$1", [draftId, historyRevision]);
    }
    await client.query(
      "UPDATE script_drafts SET review_status='pending_expert_review', assigned_reviewer_email=$2, assigned_reviewer_name=$3 WHERE id=$1",
      [draftId, expert.email, expert.name],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally { client.release(); }
}

export async function submitExpertDecision(input: {
  draftId: string;
  expectedHistoryHash: string;
  expectedHistoryRevision: number;
  outcome: ExpertReviewOutcome;
  comment: string;
  actor: ReviewAccount;
}) {
  if (input.actor.role !== "expert") throw new ScriptReviewError("Chỉ chuyên gia được phân công mới có thể duyệt.");
  if (!["approved", "changes_requested", "rejected"].includes(input.outcome)) throw new ScriptReviewError("Kết quả duyệt không hợp lệ.");
  const comment = input.comment.trim();
  if (comment.length > 4000 || (input.outcome !== "approved" && !comment)) throw new ScriptReviewError("Cần ghi nhận xét (tối đa 4.000 ký tự) cho kết quả này.");

  const client = await getDb().connect();
  try {
    await client.query("BEGIN");
    const draft = await loadDraftForUpdate(client, input.draftId);
    if (!draft || draft.reviewStatus !== "pending_expert_review" || draft.assignedReviewerEmail !== input.actor.email || draft.organizationId !== input.actor.organizationId) {
      throw new ScriptReviewError("Bạn không được giao duyệt kịch bản này hoặc kịch bản không còn chờ duyệt.");
    }
    if (draft.historyRevision !== input.expectedHistoryRevision) throw new ScriptReviewError("Phiên bản duyệt đã thay đổi. Tải lại kịch bản trước khi duyệt.");
    const sources = await loadSources(client, input.draftId);
    const historyHash = calculateHistoryHash(draft.content, sources);
    if (historyHash !== input.expectedHistoryHash) throw new ScriptReviewError("Nội dung lịch sử đã thay đổi. Tải lại bản mới trước khi duyệt.");
    await client.query(
      `INSERT INTO script_review_events(id,draft_id,stage,history_revision,history_hash,reviewer_email,reviewer_name,outcome,comment)
       VALUES($1,$2,'expert',$3,$4,$5,$6,$7,$8)`,
      [randomUUID(), input.draftId, draft.historyRevision, historyHash, input.actor.email, input.actor.name, input.outcome, comment],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error instanceof ScriptReviewError) throw error;
    throw new ScriptReviewError("Không thể lưu kết quả duyệt.");
  } finally { client.release(); }
}

export function expertCandidates(organizationId: string) {
  return getAccounts()
    .filter((account) => account.role === "expert" && account.organizationId === organizationId)
    .map(({ email, name }) => ({ email, name }));
}
