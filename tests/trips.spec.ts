import { randomBytes, randomUUID } from "node:crypto";
import { test, expect, type Browser, type Page, type Request } from "@playwright/test";
import { testPassword, testM8OrganizationId, testM8TeacherId, m8TestAccounts } from "./fixtures/auth";
import { testDb } from "./fixtures/organizations";
import {
  assignExpertReviewer, calculateHistoryHash, getTeacherReviewBundle, submitExpertDecision, submitTeacherReview,
  type ReviewAccount,
} from "../src/lib/scripts/review";
import { addTripGroup, changeTripStatus, createTrip, getTrip, listTripOptions, listTrips } from "../src/lib/trips/repository";

process.env.AUTH_ACCOUNTS = JSON.stringify(m8TestAccounts);
process.env.TRIP_JOIN_CODE_SECRET ??= randomBytes(32).toString("hex");

const content = {
  schemaVersion: 1 as const,
  title: "Kịch bản chuyến đi kiểm thử",
  synopsis: "Tóm tắt nội dung lịch sử đã duyệt.",
  story: "Cốt truyện kiểm thử.",
  tasks: [{ title: "Hoạt động ban đầu", content: "Nội dung hoạt động.", question: "Câu hỏi?", hints: ["Gợi ý"], sourceIds: [] as string[], unverifiedClaims: ["Giữ nguyên tuyên bố"] }],
  extensions: {},
};

const admin: ReviewAccount = { email: "admin@example.test", name: "Quản trị kiểm thử", role: "admin", organizationId: null };
const expert: ReviewAccount = { email: "m8-expert@example.test", name: "Chuyên gia M8 kiểm thử", role: "expert", organizationId: testM8OrganizationId };
const teacher: ReviewAccount & { teacherId: string } = { email: "m8-teacher@example.test", name: "Giáo viên M8 kiểm thử", role: "teacher", organizationId: testM8OrganizationId, teacherId: testM8TeacherId };

async function withTestDatabase<T>(run: () => Promise<T>): Promise<T> {
  const previous = process.env.DATABASE_URL;
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  try { return await run(); }
  finally {
    if (previous === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previous;
  }
}

async function seedClass() {
  const id = randomUUID();
  const db = testDb();
  try { await db.query("INSERT INTO classes(id,organization_id,name) VALUES($1,$2,$3)", [id, testM8OrganizationId, `Lớp M9 ${id.slice(0, 6)}`]); }
  finally { await db.end(); }
  return id;
}

async function seedDraft(fullyApproved = true) {
  const draftId = randomUUID();
  const sourceId = randomUUID();
  const source = { id: sourceId, title: "Nguồn M9", url: "https://example.org/m9-source", content: "Nội dung tài liệu nguồn đã duyệt." };
  const draftContent = { ...content, tasks: [{ ...content.tasks[0], sourceIds: [sourceId] }] };
  const db = testDb();
  try {
    await db.query("INSERT INTO documents(id,filename,content,uploaded_by,organization_id,title,source_url) VALUES($1,$2,$3,$4,$5,$2,$6)", [sourceId, source.title, source.content, admin.email, testM8OrganizationId, source.url]);
    await db.query(
      `INSERT INTO script_drafts(id,organization_id,title,content,provider,model,created_by,input_tokens,output_tokens,cost_usd)
       VALUES($1,$2,$3,$4,'test','mock',$5,1,1,0)`,
      [draftId, testM8OrganizationId, draftContent.title, JSON.stringify(draftContent), admin.email],
    );
    await db.query("INSERT INTO script_draft_sources(draft_id,document_id) VALUES($1,$2)", [draftId, sourceId]);
  } finally { await db.end(); }
  if (fullyApproved) {
    const historyHash = calculateHistoryHash(draftContent, [source]);
    await withTestDatabase(async () => {
      await assignExpertReviewer(draftId, expert.email, admin);
      await submitExpertDecision({ draftId, expectedHistoryHash: historyHash, expectedHistoryRevision: 1, outcome: "approved", comment: "", actor: expert });
      const bundle = await getTeacherReviewBundle(draftId, teacher);
      await submitTeacherReview({
        draftId, expectedHistoryHash: bundle!.historyHash, expectedActivityHash: bundle!.activityHash,
        expectedHistoryRevision: 1, activities: bundle!.draft.content.tasks.map(({ title, content: taskContent, question, hints }) => ({ title, content: taskContent, question, hints })), actor: teacher,
      });
    });
  }
  return { draftId, sourceId, source, draftContent };
}

async function login(page: Page, email = teacher.email) {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(testPassword);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/staff$/);
}

test("giáo viên tạo chuyến đi, ghim kịch bản, quản lý nhóm và cấp lại mã", async ({ page }) => {
  const classId = await seedClass();
  const { draftId, draftContent } = await seedDraft();
  await login(page);
  await page.goto("/staff/trips/new");
  await expect(page.getByLabel("Kịch bản đã qua hai bước duyệt").locator(`option[value="${draftId}"]`)).toHaveCount(1);
  await page.getByLabel("Lớp").selectOption(classId);
  await page.getByLabel("Kịch bản đã qua hai bước duyệt").selectOption(draftId);
  await page.getByLabel("Tên chuyến đi").fill("Tham quan Thành cổ");
  await page.getByLabel("Số học sinh tối đa mỗi nhóm").fill("8");
  const createRequestPromise = page.waitForRequest((request) => request.method() === "POST" && request.url().includes("/staff/trips/new"));
  await page.getByRole("button", { name: "Tạo chuyến đi" }).click();
  await createRequestPromise;
  await expect(page.getByRole("heading", { name: "Đã tạo chuyến đi" })).toBeVisible();
  const joinCode = (await page.locator("p.font-mono").textContent())!.trim();
  expect(joinCode).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);
  const detailLink = page.getByRole("link", { name: "Mở chuyến đi" });
  const tripPath = await detailLink.getAttribute("href");
  expect(tripPath).toMatch(/^\/staff\/trips\/[a-f0-9-]+$/i);
  await detailLink.click();

  await page.getByPlaceholder("Tên nhóm").fill("Nhóm 1");
  await page.getByRole("button", { name: "Thêm nhóm" }).click();
  await expect(page.getByText("Nhóm 1", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Lên kế hoạch" }).click();
  await page.getByRole("button", { name: "Bắt đầu chuyến đi" }).click();
  await expect(page.getByText("Trạng thái:").locator(".." )).toContainText("Đang diễn ra");

  const db = testDb();
  try {
    const trip = await db.query<{ status: string; script_draft_id: string; script_history_revision: number; script_snapshot: typeof draftContent; script_history_hash: string }>(
      "SELECT status,script_draft_id,script_history_revision,script_snapshot,script_history_hash FROM trips WHERE id=$1", [tripPath!.split("/").at(-1)],
    );
    expect(trip.rows[0]).toMatchObject({ status: "in_progress", script_draft_id: draftId, script_history_revision: 1, script_snapshot: draftContent });
    const codes = await db.query<{ code_hash: string; revoked_at: Date | null }>("SELECT code_hash,revoked_at FROM trip_join_codes WHERE trip_id=$1 ORDER BY created_at,id", [tripPath!.split("/").at(-1)]);
    expect(codes.rows).toHaveLength(1);
    expect(codes.rows[0].code_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(codes.rows[0].code_hash).not.toContain(joinCode);
    const secondTripId = randomUUID();
    await db.query(
      `INSERT INTO trips(id,organization_id,class_id,script_draft_id,created_by_email,name,max_group_size,
        script_history_revision,script_history_hash,script_activity_hash,script_snapshot,source_snapshot)
       SELECT $2,organization_id,class_id,script_draft_id,created_by_email,'Chuyến nháp kiểm tra',max_group_size,
        script_history_revision,script_history_hash,script_activity_hash,script_snapshot,source_snapshot
       FROM trips WHERE id=$1`, [tripPath!.split("/").at(-1), secondTripId],
    );
    const group = await db.query<{ id: string }>("SELECT id FROM trip_groups WHERE trip_id=$1 LIMIT 1", [tripPath!.split("/").at(-1)]);
    await expect(db.query("UPDATE trip_groups SET trip_id=$2 WHERE id=$1", [group.rows[0].id, secondTripId])).rejects.toThrow("cannot be moved between trips");
    await expect(db.query("UPDATE trips SET status='planned' WHERE id=$1", [tripPath!.split("/").at(-1)])).rejects.toThrow("Invalid trip status transition");
    await expect(db.query("UPDATE trips SET name='Sửa sau khi bắt đầu' WHERE id=$1", [tripPath!.split("/").at(-1)])).rejects.toThrow("locked after start");
  } finally { await db.end(); }

  await page.getByRole("button", { name: "Thu hồi mã cũ và cấp mã mới" }).click();
  const rotatedCode = (await page.locator("p.font-mono").textContent())!.trim();
  expect(rotatedCode).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);
  expect(rotatedCode).not.toBe(joinCode);
  const checkDb = testDb();
  try {
    const codes = await checkDb.query<{ revoked_at: Date | null }>("SELECT revoked_at FROM trip_join_codes WHERE trip_id=$1 ORDER BY created_at,id", [tripPath!.split("/").at(-1)]);
    expect(codes.rows).toHaveLength(2);
    expect(codes.rows[0].revoked_at).not.toBeNull();
    expect(codes.rows[1].revoked_at).toBeNull();
  } finally { await checkDb.end(); }
});

test("server action từ chối trực tiếp draft chưa duyệt và người không đủ quyền", async ({ page, browser }) => {
  const classId = await seedClass();
  const { draftId: unapprovedId } = await seedDraft(false);
  await withTestDatabase(async () => {
    const options = await listTripOptions(testM8OrganizationId, teacher);
    expect(options.scripts.some((item) => item.id === unapprovedId)).toBe(false);
    await expect(createTrip({ organizationId: testM8OrganizationId, classId, scriptDraftId: unapprovedId, name: "Sai duyệt", maxGroupSize: 6, scheduledAt: "" }, teacher)).rejects.toThrow("đủ hai bước duyệt");
    await expect(listTrips({ email: expert.email, role: "expert", organizationId: testM8OrganizationId })).rejects.toThrow("Không có quyền");
  });

  await login(page);
  await page.goto("/staff/trips/new");
  await page.getByLabel("Lớp").selectOption(classId);
  await page.getByLabel("Kịch bản đã qua hai bước duyệt").evaluate((select, draftId) => {
    const scriptSelect = select as HTMLSelectElement;
    const option = document.createElement("option");
    option.value = draftId;
    option.textContent = "Draft chưa duyệt được chèn trực tiếp";
    scriptSelect.append(option);
    scriptSelect.value = draftId;
  }, unapprovedId);
  await page.getByLabel("Tên chuyến đi").fill("Không được tạo");
  await page.getByLabel("Số học sinh tối đa mỗi nhóm").fill("6");
  const invalidCreateRequestPromise = page.waitForRequest((request) => request.method() === "POST" && request.url().includes("/staff/trips/new"));
  await page.getByRole("button", { name: "Tạo chuyến đi" }).click();
  const invalidCreateRequest = await invalidCreateRequestPromise;
  await expect(page.locator('p[role="alert"]')).toContainText("đủ hai bước duyệt");

  const expertContext = await browser.newContext();
  try {
    const expertPage = await expertContext.newPage();
    await login(expertPage, expert.email);
    const denied = await replayActionAs(expertContext, invalidCreateRequest);
    expect(denied).toContain("Không có quyền tạo chuyến đi");
  } finally { await expertContext.close(); }
  const checkDb = testDb();
  try { expect((await checkDb.query("SELECT id FROM trips WHERE script_draft_id=$1", [unapprovedId])).rows).toHaveLength(0); }
  finally { await checkDb.end(); }
});

test("người khác không sửa được và bắt đầu chặn phiên bản đã đổi", async () => {
  const classId = await seedClass();
  const { draftId, sourceId } = await seedDraft();
  const created = await withTestDatabase(() => createTrip({ organizationId: testM8OrganizationId, classId, scriptDraftId: draftId, name: "Phiên bản ghim", maxGroupSize: 6, scheduledAt: "" }, teacher));
  await withTestDatabase(() => expect(changeTripStatus(created.id, "in_progress", teacher)).rejects.toThrow("Không thể chuyển trạng thái draft"));
  await withTestDatabase(() => addTripGroup(created.id, "Nhóm A", teacher));
  await withTestDatabase(() => changeTripStatus(created.id, "planned", teacher));
  const otherTeacher = { ...teacher, email: "other-teacher@example.test" };
  await withTestDatabase(async () => {
    await expect(addTripGroup(created.id, "Nhóm trái phép", otherTeacher)).rejects.toThrow("Không tìm thấy chuyến đi hoặc bạn không có quyền xem");
    await expect(getTrip(created.id, otherTeacher)).resolves.toBeNull();
  });

  const db = testDb();
  try { await db.query("UPDATE documents SET content='Nguồn đã đổi sau khi ghim.' WHERE id=$1", [sourceId]); }
  finally { await db.end(); }
  await withTestDatabase(() => expect(changeTripStatus(created.id, "in_progress", teacher)).rejects.toThrow("không còn đủ điều kiện"));
  const after = await withTestDatabase(() => getTrip(created.id, teacher));
  expect(after?.status).toBe("planned");
});

async function replayActionAs(context: Awaited<ReturnType<Browser["newContext"]>>, request: Request) {
  const response = await context.request.post(request.url(), {
    headers: { "content-type": request.headers()["content-type"], "next-action": request.headers()["next-action"], origin: new URL(request.url()).origin },
    data: request.postDataBuffer()!, maxRedirects: 0,
  });
  return response.text();
}
