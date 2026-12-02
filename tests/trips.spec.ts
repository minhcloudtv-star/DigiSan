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
  test.setTimeout(120_000);
  const filename="nguon-"+randomUUID()+".txt";
  await login(page,admin.email);
  await page.goto("/staff/documents/new");
  await page.locator('[name="document"]').setInputFiles({name:filename,mimeType:"text/plain",buffer:Buffer.from("Nội dung tài liệu nguồn phục vụ chuyến học tại Thành cổ.")});
  await page.getByRole("button",{name:"Tải lên"}).click();
  await expect(page.getByRole("heading",{name:filename})).toBeVisible();
  await page.locator('select[name="organizationId"]').selectOption(testM8OrganizationId);
  await page.getByLabel("URL bài viết").fill("https://example.org/heritage-source");
  await page.getByRole("button",{name:"Gán tổ chức"}).click();
  await expect(page.getByRole("link",{name:"https://example.org/heritage-source"})).toBeVisible();
  await page.goto("/staff/scripts/new?organizationId="+testM8OrganizationId);
  await page.getByRole("checkbox",{name:new RegExp(filename)}).check();
  await page.getByRole("button",{name:"Tạo và lưu bản nháp"}).click();
  await expect(page.getByRole("heading",{name:"Hành trình qua tư liệu"})).toBeVisible();
  const draftId=page.url().split("/").at(-1)!;
  await page.goto("/staff/scripts/review/"+draftId);
  await page.getByRole("combobox",{name:"Chuyên gia",exact:true}).selectOption(expert.email);
  await page.getByRole("button",{name:"Giao duyệt"}).click();
  await expect(page.getByText("Đã phân công chuyên gia.")).toBeVisible();
  async function switchRole(email:string){
    await page.goto("/staff");await page.getByRole("button",{name:"Đăng xuất"}).click();
    await expect(page).toHaveURL(/\/login$/);await login(page,email);
  }
  await switchRole(expert.email);
  await page.goto("/staff/scripts/review/"+draftId);
  await page.getByRole("button",{name:"Duyệt",exact:true}).click();
  await expect(page.getByText("Đã lưu kết quả duyệt.")).toBeVisible();
  await switchRole(teacher.email);
  await page.goto("/staff/scripts/teacher-review/"+draftId);
  await page.getByRole("button",{name:"Lưu hoạt động và duyệt bước hai"}).click();
  await expect(page.getByText(/Đã duyệt hoạt động ·/)).toBeVisible();
  const draftDb=testDb();
  let draftContent:typeof content;
  try{draftContent=(await draftDb.query("SELECT content FROM script_drafts WHERE id=$1",[draftId])).rows[0].content}finally{await draftDb.end();}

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
  const qr = await page.getByRole("img",{name:"Mã QR cho nhóm tham gia"}).getAttribute("src");
  expect(qr).toMatch(/^data:image\/png/);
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
  await page.getByRole("link",{name:"Điểm GPS, theo dõi nhóm và báo cáo"}).click();
  await page.getByLabel("Vĩ độ").fill("16.75");
  await page.getByLabel("Kinh độ").fill("107.18");
  await page.getByLabel("Bán kính (m)").fill("50");
  await page.getByRole("button",{name:"Lưu điểm GPS"}).click();
  await expect(page.getByText("Đã lưu thay đổi.")).toBeVisible();
  await page.getByRole("link",{name:"‹ Quản lý chuyến đi"}).click();
  await page.getByRole("button", { name: "Bắt đầu chuyến đi" }).click();
  await expect(page.getByText("Trạng thái:").locator(".." )).toContainText("Đang diễn ra");

  const learner = await page.context().browser()!.newContext();
  const replacement = await page.context().browser()!.newContext();
  try {
    const student = await learner.newPage();
    const other = await replacement.newPage();
    for (const device of [student, other]) {
      await device.goto("http://127.0.0.1:3100/join");
      if(device===student){
        await student.evaluate(async data=>{
          const poster=new Image();poster.src=data!;await poster.decode();
          const canvas=document.createElement("canvas");canvas.width=canvas.height=380;
          const context=canvas.getContext("2d")!;
          const paint=()=>{context.imageSmoothingEnabled=false;context.drawImage(poster,0,0,380,380)};
          paint();setInterval(paint,100);
          Object.defineProperty(navigator.mediaDevices,"getUserMedia",{value:async()=>canvas.captureStream(10)});
        },qr);
        await student.getByRole("button",{name:"Quét mã QR"}).click();
        await expect(student.getByLabel("Mã chuyến đi")).toHaveValue(joinCode);
      }else await device.getByLabel("Mã chuyến đi").fill(joinCode);
      await device.getByRole("button", {name:"Tìm chuyến đi"}).click();
      await expect(device.getByLabel("Nhóm của bạn")).toBeVisible();
    }
    await Promise.all([student,other].map(device=>device.getByRole("button",{name:"Vào nhóm"}).click()));
    await expect.poll(()=>[student,other].filter(device=>device.url().endsWith("/group")).length).toBe(1);
    const [winner, next] = student.url().endsWith("/group") ? [student,other] : [other,student];
    await expect(next.getByText(/Không thể nhận nhóm/)).toBeVisible();
    await page.getByText("Đổi thiết bị",{exact:true}).click();
    await page.getByRole("button",{name:"Cấp mã đổi thiết bị"}).click();
    await expect(page.locator("output")).toContainText("10 phút");
    await next.getByLabel("Mã đổi thiết bị").fill((await page.locator("output").innerText()).split(" ")[0]);
    await next.getByRole("button",{name:"Vào nhóm"}).click();
    await expect(next).toHaveURL(/\/group$/);
    await winner.reload();
    await expect(winner).toHaveURL(/\/join$/);
    if (process.env.M2_TEST_PRODUCTION === "1") {
      await next.context().grantPermissions(["geolocation"]);
      await next.context().setGeolocation({latitude:16.70,longitude:107.18,accuracy:4});
      await next.getByRole("button",{name:"Check-in GPS"}).click();
      await expect(next.getByText(/chưa nằm đủ gần/)).toBeVisible();
      await expect(next.getByLabel("Câu trả lời của nhóm")).toHaveCount(0);
      await next.context().setGeolocation({latitude:16.75,longitude:107.18,accuracy:4});
    }
    await next.getByRole("button",{name:"Check-in GPS"}).click();
    await expect(next.getByLabel("Câu trả lời của nhóm")).toBeVisible();
    await next.getByRole("button",{name:"Xin gợi ý tiếp theo"}).click();
    await expect(next.getByRole("heading",{name:"Ba lô tư liệu"})).toBeVisible();
    await next.getByLabel("Hỏi theo tài liệu đã duyệt").fill("Tài liệu nguồn ghi nội dung gì?");
    await next.getByRole("button",{name:"Hỏi AI Tutor"}).click();
    await expect(next.getByText(/Trích đoạn liên quan/)).toBeVisible();
    await next.getByLabel("Câu trả lời của nhóm").fill("Minh chứng của nhóm ở chặng đầu.");
    await next.getByRole("button",{name:"Lưu và tiếp tục"}).click();
    await expect(next.getByText("Chờ giáo viên chấm")).toBeVisible();
    await page.getByRole("link",{name:"Điểm GPS, theo dõi nhóm và báo cáo"}).click();
    await page.locator("summary").filter({hasText:"Đã nộp"}).click();
    await page.getByLabel("Điểm (0–10)").fill("8");
    await page.getByRole("button",{name:"Lưu điểm"}).click();
    await expect(page.getByText("Đã lưu thay đổi.")).toBeVisible();
    await next.reload();
    await expect(next.getByText("8/10 điểm")).toBeVisible();
    await page.getByRole("link",{name:"‹ Quản lý chuyến đi"}).click();

  } finally { await learner.close(); await replacement.close(); }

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
  await page.getByRole("button",{name:"Hoàn tất chuyến đi"}).click();
  await page.getByRole("link",{name:"Điểm GPS, theo dõi nhóm và báo cáo"}).click();
  await expect(page.getByRole("heading",{name:"Báo cáo chuyến học"})).toBeVisible();
  await expect(page.getByText(/Tổng điểm đã chấm: 8/)).toBeVisible();
  const retentionDb=testDb();
  try {
    const tripId=tripPath!.split("/").at(-1);
    await retentionDb.query("UPDATE trips SET completed_at=now()-interval '91 days' WHERE id=$1",[tripId]);
    const {purgeExpired}=await import("../src/lib/learning/repository");
    await withTestDatabase(purgeExpired);
    for(const table of ["group_devices","group_work","group_interactions"]){
      const left=await retentionDb.query("SELECT 1 FROM "+table+" w JOIN trip_groups g ON g.id=w.group_id WHERE g.trip_id=$1",[tripId]);
      expect(left.rowCount).toBe(0);
    }
  }finally{await retentionDb.end()}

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
