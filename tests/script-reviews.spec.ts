import { randomUUID } from "node:crypto";
import { test, expect, type Browser, type Page, type Request } from "@playwright/test";
import { testAccounts, testPassword, testOrganizationId } from "./fixtures/auth";
import { testDb } from "./fixtures/organizations";
import {
  assignExpertReviewer,
  calculateHistoryHash,
  isScriptReadyForTrip,
  ScriptReviewError,
  submitExpertDecision,
  type ReviewAccount,
} from "../src/lib/scripts/review";

process.env.AUTH_ACCOUNTS = JSON.stringify(testAccounts);

async function withTestDatabase<T>(run: () => Promise<T>): Promise<T> {
  const previous = process.env.DATABASE_URL;
  if (!process.env.TEST_DATABASE_URL) throw new Error("Thiếu TEST_DATABASE_URL.");
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  try { return await run(); }
  finally {
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
  }
}

const content = {
  schemaVersion: 1 as const,
  title: "Kịch bản M7 kiểm thử",
  synopsis: "Tóm tắt lịch sử kiểm thử.",
  story: "Cốt truyện lịch sử kiểm thử.",
  tasks: [{ title: "Nhiệm vụ", content: "Hoạt động", question: "Câu hỏi", hints: ["Gợi ý"], sourceIds: [] as string[], unverifiedClaims: ["Chưa xác minh"] }],
  extensions: {},
};

async function login(page: Page, role: "admin" | "teacher" | "expert") {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(`${role}@example.test`);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(testPassword);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/staff$/);
}

async function seedDraft() {
  const db = testDb();
  const draftId = randomUUID();
  const sourceId = randomUUID();
  const source = { id: sourceId, title: "Nguồn M7", url: "https://example.org/m7", content: "Nội dung nguồn lịch sử M7." };
  try {
    await db.query(
      "INSERT INTO documents(id,filename,content,uploaded_by,organization_id,title,source_url) VALUES($1,$2,$3,$4,$5,$2,$6)",
      [source.id, source.title, source.content, "admin@example.test", testOrganizationId, source.url],
    );
    const draftContent = { ...content, tasks: [{ ...content.tasks[0], sourceIds: [sourceId] }] };
    await db.query(
      `INSERT INTO script_drafts(id,organization_id,title,content,provider,model,created_by,input_tokens,output_tokens,cost_usd)
       VALUES($1,$2,$3,$4,'test','mock','admin@example.test',20,30,0)`,
      [draftId, testOrganizationId, draftContent.title, JSON.stringify(draftContent)],
    );
    await db.query("INSERT INTO script_draft_sources(draft_id,document_id) VALUES($1,$2)", [draftId, sourceId]);
    return { draftId, sourceId, draftContent, source };
  } finally { await db.end(); }
}

const admin: ReviewAccount = { email: "admin@example.test", name: "Quản trị kiểm thử", role: "admin", organizationId: null };
const expert: ReviewAccount = { email: "expert@example.test", name: "Chuyên gia kiểm thử", role: "expert", organizationId: testOrganizationId };
const teacher: ReviewAccount = { email: "teacher@example.test", name: "Giáo viên kiểm thử", role: "teacher", organizationId: testOrganizationId };

test("admin phân công, chuyên gia duyệt đúng bản và lịch sử không thể sửa/xóa", async ({ page, browser }) => {
  const { draftId } = await seedDraft();
  await login(page, "admin");
  await page.goto(`/staff/scripts/review/${draftId}`);
  await expect(page.getByText("Nội dung nguồn lịch sử M7.")).toBeVisible();
  await page.getByLabel("Chuyên gia").selectOption("expert@example.test");
  const assignRequestPromise = page.waitForRequest((request) => request.method() === "POST" && request.url().includes(`/staff/scripts/review/${draftId}`));
  await page.getByRole("button", { name: "Giao duyệt" }).click();
  const assignRequest = await assignRequestPromise;
  await expect(page.getByText("Chờ chuyên gia duyệt")).toBeVisible();

  const teacherContext = await browser.newContext();
  try {
    const teacherPage = await teacherContext.newPage();
    await login(teacherPage, "teacher");
    const deniedAssign = await teacherContext.request.post(assignRequest.url(), {
      headers: { "content-type": assignRequest.headers()["content-type"], "next-action": assignRequest.headers()["next-action"], origin: new URL(assignRequest.url()).origin },
      data: assignRequest.postDataBuffer()!, maxRedirects: 0,
    });
    const deniedAssignText = await deniedAssign.text();
    expect(deniedAssign.headers()["x-action-redirect"] ?? deniedAssignText).toContain("error=permission");
  } finally { await teacherContext.close(); }

  const expertContext = await browser.newContext();
  try {
    const expertPage = await expertContext.newPage();
    await login(expertPage, "expert");
    await expertPage.goto(`/staff/scripts/review/${draftId}`);
    await expect(expertPage.getByText("Cốt truyện lịch sử kiểm thử.")).toBeVisible();
    const decisionRequestPromise = expertPage.waitForRequest((request) => request.method() === "POST" && request.url().includes(`/staff/scripts/review/${draftId}`));
    await expertPage.getByRole("button", { name: "Duyệt" }).click();
    const decisionRequest = await decisionRequestPromise;
    await expect(expertPage.getByText("Đã lưu kết quả duyệt.")).toBeVisible();

    const deniedDecision = await teacherContextClosedPost(browser, decisionRequest);
    expect(deniedDecision).toContain("error=permission");
  } finally { await expertContext.close(); }

  const db = testDb();
  try {
    expect((await db.query("SELECT review_status FROM script_drafts WHERE id=$1", [draftId])).rows[0].review_status).toBe("expert_approved");
    const event = await db.query("SELECT outcome,reviewer_email FROM script_review_events WHERE draft_id=$1", [draftId]);
    expect(event.rows).toEqual([{ outcome: "approved", reviewer_email: "expert@example.test" }]);
    await expect(db.query("UPDATE script_review_events SET outcome='rejected' WHERE draft_id=$1", [draftId])).rejects.toThrow("append-only");
    await expect(db.query("DELETE FROM script_review_events WHERE draft_id=$1", [draftId])).rejects.toThrow("append-only");
  } finally { await db.end(); }
});

async function teacherContextClosedPost(browser: Browser, request: Request) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await login(page, "teacher");
    const response = await context.request.post(request.url(), {
      headers: { "content-type": request.headers()["content-type"], "next-action": request.headers()["next-action"], origin: new URL(request.url()).origin },
      data: request.postDataBuffer()!, maxRedirects: 0,
    });
    return response.text();
  } finally { await context.close(); }
}

test("server và DB chặn quyền/trạng thái sai, khóa cạnh tranh, phiên bản cũ không được duyệt lại", async () => {
  const { draftId, sourceId, draftContent, source } = await seedDraft();
  await withTestDatabase(async () => {
    await expect(assignExpertReviewer(draftId, expert.email, teacher)).rejects.toThrow(ScriptReviewError);
    await assignExpertReviewer(draftId, expert.email, admin);
  });
  const initialSources = [{ ...source }];
  const oldHash = calculateHistoryHash(draftContent, initialSources);
  const db = testDb();
  try {
    await db.query("UPDATE documents SET content='Nguồn đã thay đổi.' WHERE id=$1", [sourceId]);
  } finally { await db.end(); }
  await withTestDatabase(async () => {
    await expect(submitExpertDecision({ draftId, expectedHistoryHash: oldHash, expectedHistoryRevision: 1, outcome: "approved", comment: "", actor: expert })).rejects.toThrow("đã thay đổi");
    await assignExpertReviewer(draftId, expert.email, admin);
  });
  const freshHash = calculateHistoryHash(draftContent, [{ ...source, content: "Nguồn đã thay đổi." }]);
  const decisions = await withTestDatabase(() => Promise.allSettled([
    submitExpertDecision({ draftId, expectedHistoryHash: freshHash, expectedHistoryRevision: 2, outcome: "approved", comment: "", actor: expert }),
    submitExpertDecision({ draftId, expectedHistoryHash: freshHash, expectedHistoryRevision: 2, outcome: "rejected", comment: "Không phù hợp.", actor: expert }),
  ]));
  expect(decisions.filter((decision) => decision.status === "fulfilled")).toHaveLength(1);
  expect(decisions.filter((decision) => decision.status === "rejected")).toHaveLength(1);

  const invalidId = randomUUID();
  const pool = testDb();
  try {
    await pool.query(
      `INSERT INTO script_drafts(id,organization_id,title,content,provider,model,created_by,input_tokens,output_tokens,cost_usd)
       VALUES($1,$2,'Draft trạng thái sai',$3,'test','mock','admin@example.test',1,1,0)`,
      [invalidId, testOrganizationId, JSON.stringify(content)],
    );
    await expect(pool.query("UPDATE script_drafts SET review_status='expert_approved' WHERE id=$1", [invalidId])).rejects.toThrow("Invalid script review status transition");
    const row = await pool.query("SELECT review_status,history_revision FROM script_drafts WHERE id=$1", [draftId]);
    expect(row.rows[0]).toEqual({ review_status: "expert_approved", history_revision: 2 });
    expect((await pool.query("SELECT count(*)::int AS n FROM script_review_events WHERE draft_id=$1", [draftId])).rows[0].n).toBe(1);
  } finally { await pool.end(); }
});

test("readiness yêu cầu hai bước và đúng fingerprint lịch sử/hoạt động", () => {
  const hashes = { currentHistoryHash: "history-v1", currentActivityHash: "activity-v1" };
  expect(isScriptReadyForTrip({ ...hashes, expertApprovedHistoryHash: "history-v1", teacherApprovedHistoryHash: null, teacherApprovedActivityHash: null })).toBe(false);
  expect(isScriptReadyForTrip({ ...hashes, expertApprovedHistoryHash: "history-v1", teacherApprovedHistoryHash: "history-v1", teacherApprovedActivityHash: "activity-v1" })).toBe(true);
  expect(isScriptReadyForTrip({ ...hashes, expertApprovedHistoryHash: "history-v1", teacherApprovedHistoryHash: "history-v1", teacherApprovedActivityHash: "activity-old" })).toBe(false);
});

test("lưu yêu cầu sửa/từ chối và gửi lại sau khi nội dung lịch sử đổi mà vẫn giữ mọi sự kiện", async () => {
  const first = await seedDraft();
  const firstHash = calculateHistoryHash(first.draftContent, [first.source]);
  await withTestDatabase(async () => {
    await assignExpertReviewer(first.draftId, expert.email, admin);
    await submitExpertDecision({ draftId: first.draftId, expectedHistoryHash: firstHash, expectedHistoryRevision: 1, outcome: "changes_requested", comment: "Bổ sung căn cứ nguồn.", actor: expert });
  });
  const db = testDb();
  try { await db.query("UPDATE documents SET content='Nguồn lịch sử đã bổ sung.' WHERE id=$1", [first.sourceId]); }
  finally { await db.end(); }
  const revisedHash = calculateHistoryHash(first.draftContent, [{ ...first.source, content: "Nguồn lịch sử đã bổ sung." }]);
  await withTestDatabase(async () => {
    await assignExpertReviewer(first.draftId, expert.email, admin);
    await submitExpertDecision({ draftId: first.draftId, expectedHistoryHash: revisedHash, expectedHistoryRevision: 2, outcome: "approved", comment: "", actor: expert });
  });

  const second = await seedDraft();
  const secondHash = calculateHistoryHash(second.draftContent, [second.source]);
  await withTestDatabase(async () => {
    await assignExpertReviewer(second.draftId, expert.email, admin);
    await submitExpertDecision({ draftId: second.draftId, expectedHistoryHash: secondHash, expectedHistoryRevision: 1, outcome: "rejected", comment: "Nguồn chưa đủ tin cậy.", actor: expert });
  });

  const verify = testDb();
  try {
    expect((await verify.query("SELECT review_status FROM script_drafts WHERE id=$1", [first.draftId])).rows[0].review_status).toBe("expert_approved");
    expect((await verify.query("SELECT history_revision,outcome,comment FROM script_review_events WHERE draft_id=$1 ORDER BY created_at,id", [first.draftId])).rows).toEqual([
      { history_revision: 1, outcome: "changes_requested", comment: "Bổ sung căn cứ nguồn." },
      { history_revision: 2, outcome: "approved", comment: "" },
    ]);
    expect((await verify.query("SELECT review_status FROM script_drafts WHERE id=$1", [second.draftId])).rows[0].review_status).toBe("rejected");
  } finally { await verify.end(); }
});
