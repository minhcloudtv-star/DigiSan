import { randomUUID } from "node:crypto";
import { test, expect, type Page } from "@playwright/test";
import { testAccounts, m8TestAccounts, testPassword, testM8OrganizationId, testM8TeacherId } from "./fixtures/auth";
import { testDb } from "./fixtures/organizations";
import {
  assignExpertReviewer,
  calculateActivityHash,
  calculateHistoryHash,
  getTeacherReviewBundle,
  isDraftReadyForTrip,
  isScriptReadyForTrip,
  ScriptReviewError,
  submitExpertDecision,
  submitTeacherReview,
  type ReviewAccount,
} from "../src/lib/scripts/review";

process.env.AUTH_ACCOUNTS = JSON.stringify([...testAccounts, ...m8TestAccounts]);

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
  title: "Kịch bản M8 kiểm thử",
  synopsis: "Tóm tắt lịch sử ban đầu.",
  story: "Cốt truyện lịch sử ban đầu.",
  tasks: [{ title: "Hoạt động ban đầu", content: "Nội dung hoạt động ban đầu", question: "Câu hỏi ban đầu?", hints: ["Gợi ý ban đầu"], sourceIds: [] as string[], unverifiedClaims: ["Giữ nguyên tuyên bố"] }],
  extensions: { keep: "metadata" },
};
const admin: ReviewAccount = { email: "admin@example.test", name: "Quản trị kiểm thử", role: "admin", organizationId: null };
const expert: ReviewAccount = { email: "m8-expert@example.test", name: "Chuyên gia M8 kiểm thử", role: "expert", organizationId: testM8OrganizationId };
const teacher: ReviewAccount & { teacherId: string } = { email: "m8-teacher@example.test", name: "Giáo viên M8 kiểm thử", role: "teacher", organizationId: testM8OrganizationId, teacherId: testM8TeacherId };

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(teacher.email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(testPassword);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/staff$/);
}

async function seedExpertApprovedDraft() {
  const db = testDb();
  const draftId = randomUUID();
  const sourceId = randomUUID();
  const source = { id: sourceId, title: "Tài liệu M8", url: "https://example.org/m8", content: "Tài liệu lịch sử đã duyệt." };
  const draftContent = { ...content, tasks: [{ ...content.tasks[0], sourceIds: [sourceId] }] };
  try {
    await db.query("INSERT INTO documents(id,filename,content,uploaded_by,organization_id,title,source_url) VALUES($1,$2,$3,$4,$5,$2,$6)", [sourceId, source.title, source.content, admin.email, testM8OrganizationId, source.url]);
    await db.query(
      `INSERT INTO script_drafts(id,organization_id,title,content,provider,model,created_by,input_tokens,output_tokens,cost_usd)
       VALUES($1,$2,$3,$4,'test','mock',$5,1,1,0)`,
      [draftId, testM8OrganizationId, draftContent.title, JSON.stringify(draftContent), admin.email],
    );
    await db.query("INSERT INTO script_draft_sources(draft_id,document_id) VALUES($1,$2)", [draftId, sourceId]);
  } finally { await db.end(); }
  const historyHash = calculateHistoryHash(draftContent, [source]);
  await withTestDatabase(async () => {
    await assignExpertReviewer(draftId, expert.email, admin);
    await submitExpertDecision({ draftId, expectedHistoryHash: historyHash, expectedHistoryRevision: 1, outcome: "approved", comment: "", actor: expert });
  });
  return { draftId, sourceId, source, draftContent };
}

test("teacher sửa đúng trường hoạt động, duyệt bước hai và lịch sử M7 vẫn được giữ", async () => {
  const { draftId, sourceId, draftContent, source } = await seedExpertApprovedDraft();
  const initialBundle = await withTestDatabase(() => getTeacherReviewBundle(draftId, teacher));
  expect(initialBundle?.historyHash).toBe(calculateHistoryHash(draftContent, [source]));
  const maliciousActivity = {
    title: "Tiêu đề hoạt động đã sửa", content: "Nội dung hoạt động đã sửa", question: "Câu hỏi mới?", hints: ["Gợi ý mới"],
    synopsis: "Giả mạo trường không được phép", sourceIds: [] as string[], unverifiedClaims: [] as string[],
  } as unknown as { title: string; content: string; question: string; hints: string[] };
  await withTestDatabase(() => submitTeacherReview({
    draftId,
    expectedHistoryHash: initialBundle!.historyHash,
    expectedActivityHash: initialBundle!.activityHash,
    expectedHistoryRevision: 1,
    activities: [maliciousActivity],
    actor: teacher,
  }));

  const db = testDb();
  try {
    const row = await db.query<{ review_status: string; content: typeof draftContent }>("SELECT review_status,content FROM script_drafts WHERE id=$1", [draftId]);
    expect(row.rows[0].review_status).toBe("fully_approved");
    expect(row.rows[0].content).toMatchObject({
      title: draftContent.title,
      synopsis: draftContent.synopsis,
      story: draftContent.story,
      extensions: draftContent.extensions,
      tasks: [{ title: "Tiêu đề hoạt động đã sửa", content: "Nội dung hoạt động đã sửa", question: "Câu hỏi mới?", hints: ["Gợi ý mới"], sourceIds: [sourceId], unverifiedClaims: ["Giữ nguyên tuyên bố"] }],
    });
    const events = await db.query("SELECT stage,history_revision,reviewer_teacher_id,outcome FROM script_review_events WHERE draft_id=$1 ORDER BY created_at,id", [draftId]);
    expect(events.rows).toEqual([
      { stage: "expert", history_revision: 1, reviewer_teacher_id: null, outcome: "approved" },
      { stage: "teacher", history_revision: 1, reviewer_teacher_id: testM8TeacherId, outcome: "approved" },
    ]);
    const current = row.rows[0].content;
    expect(isScriptReadyForTrip({
      currentHistoryHash: calculateHistoryHash(current, [source]),
      expertApprovedHistoryHash: initialBundle!.historyHash,
      currentActivityHash: calculateActivityHash(current),
      teacherApprovedHistoryHash: initialBundle!.historyHash,
      teacherApprovedActivityHash: calculateActivityHash(current),
    })).toBe(true);
    await expect(db.query("UPDATE script_review_events SET outcome='rejected' WHERE draft_id=$1", [draftId])).rejects.toThrow("append-only");
  } finally { await db.end(); }
  await expect(withTestDatabase(() => isDraftReadyForTrip(draftId))).resolves.toBe(true);
});

test("teacher khác tổ chức, tài khoản thiếu teacherId, trạng thái và fingerprint cũ đều bị chặn", async () => {
  const { draftId } = await seedExpertApprovedDraft();
  const bundle = await withTestDatabase(() => getTeacherReviewBundle(draftId, teacher));
  await expect(withTestDatabase(() => getTeacherReviewBundle(draftId, { ...teacher, organizationId: "00000000-0000-4000-8000-000000000099" }))).resolves.toBeNull();
  await expect(withTestDatabase(() => getTeacherReviewBundle(draftId, { ...teacher, teacherId: null }))).rejects.toThrow(ScriptReviewError);
  await expect(withTestDatabase(() => submitTeacherReview({
    draftId,
    expectedHistoryHash: bundle!.historyHash,
    expectedActivityHash: "0".repeat(64),
    expectedHistoryRevision: 1,
    activities: [{ title: "T", content: "C", question: "Q", hints: [] }],
    actor: teacher,
  }))).rejects.toThrow("đã đổi");
  await expect(withTestDatabase(() => submitTeacherReview({
    draftId,
    expectedHistoryHash: bundle!.historyHash,
    expectedActivityHash: bundle!.activityHash,
    expectedHistoryRevision: 1,
    activities: [{ title: " ", content: "C", question: "Q", hints: [] }],
    actor: teacher,
  }))).rejects.toThrow("không hợp lệ");

  const db = testDb();
  try {
    await db.query("UPDATE script_drafts SET review_status='awaiting_assignment',assigned_reviewer_email=NULL,assigned_reviewer_name=NULL WHERE id=$1", [draftId]);
  } finally { await db.end(); }
  await expect(withTestDatabase(() => submitTeacherReview({
    draftId,
    expectedHistoryHash: bundle!.historyHash,
    expectedActivityHash: bundle!.activityHash,
    expectedHistoryRevision: 1,
    activities: [{ title: "T", content: "C", question: "Q", hints: [] }],
    actor: teacher,
  }))).rejects.toThrow(ScriptReviewError);
  await expect(withTestDatabase(() => isDraftReadyForTrip(draftId))).resolves.toBe(false);
});

test("giáo viên thấy hàng chờ M8 và trang chỉ đọc lịch sử có thể truy cập", async ({ page }) => {
  const { draftId } = await seedExpertApprovedDraft();
  await login(page);
  await page.goto("/staff/scripts/teacher-review");
  await expect(page.locator(`a[href="/staff/scripts/teacher-review/${draftId}"]`)).toBeVisible();
  await page.goto(`/staff/scripts/teacher-review/${draftId}`);
  await expect(page.getByText(content.synopsis)).toBeVisible();
  await expect(page.getByLabel("Tiêu đề")).toHaveValue(content.tasks[0].title);
  await expect(page.getByText("Tài liệu lịch sử đã duyệt.")).toBeVisible();
  await page.locator('[name="activityTitle"]').fill("Mục tiêu học tập sau khi chỉnh sửa");
  await page.locator('[name="activityContent"]').fill("Giáo viên đã điều chỉnh hoạt động.");
  await page.locator('[name="activityQuestion"]').fill("Học sinh rút ra điều gì?");
  await page.locator('[name="activityHints"]').fill("Gợi ý của giáo viên");
  await page.getByRole("button", { name: "Lưu hoạt động và duyệt bước hai" }).click();
  await expect(page.getByRole("status")).toHaveText("Đã lưu chỉnh sửa hoạt động và kết quả duyệt bước hai.");
});
