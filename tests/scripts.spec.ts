import { test, expect, type Page } from "@playwright/test";
import { testPassword, testOrganizationId } from "./fixtures/auth";
import { testDb } from "./fixtures/organizations";
import { validateArticles, validateDraft } from "../src/lib/scripts/schema";

async function login(page: Page, role = "admin") {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(`${role}@example.test`);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(testPassword);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/staff$/);
}

test("admin tạo, lưu và mở lại bản nháp từ nhiều bài nguồn", async ({ page }) => {
  await login(page);
  await page.goto(`/staff/scripts/new?organizationId=${testOrganizationId}`);
  await page.getByLabel("Tiêu đề", { exact: true }).nth(0).fill("Bài lịch sử 1");
  await page.getByLabel("URL HTTPS nguồn", { exact: true }).nth(0).fill("https://example.org/history");
  await page.getByLabel("Nội dung bài", { exact: true }).nth(0).fill("Tư liệu lịch sử được biên soạn từ nguồn chính thống.");
  await page.getByLabel("Tiêu đề", { exact: true }).nth(1).fill("Bài lịch sử 2");
  await page.getByLabel("URL HTTPS nguồn", { exact: true }).nth(1).fill("https://example.org/archive");
  await page.getByLabel("Nội dung bài", { exact: true }).nth(1).fill("Bài viết liên quan để đối chiếu thông tin.");
  await page.getByRole("button", { name: "Tạo và lưu bản nháp" }).click();
  await expect(page.getByRole("heading", { name: "Hành trình qua tư liệu" })).toBeVisible();
  await expect(page.getByText("Nội dung bổ sung, chưa xác minh")).toHaveCount(0);
  await expect(page.getByText(/Bài lịch sử 1; Bài lịch sử 2/)).toBeVisible();
  const draftId = page.url().split("/").at(-1)!;
  const db = testDb();
  try {
    const result = await db.query("SELECT organization_id,title,input_tokens,output_tokens,cost_usd FROM script_drafts WHERE id=$1", [draftId]);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].organization_id).toBe(testOrganizationId);
    expect(Number(result.rows[0].input_tokens)).toBeGreaterThan(0);
    const sources = await db.query("SELECT d.title,d.source_url FROM script_draft_sources ds JOIN documents d ON d.id=ds.document_id WHERE ds.draft_id=$1 ORDER BY d.title", [draftId]);
    expect(sources.rows).toEqual([{title:"Bài lịch sử 1",source_url:"https://example.org/history"},{title:"Bài lịch sử 2",source_url:"https://example.org/archive"}]);
  } finally { await db.end(); }
});

test("teacher và expert chỉ xem draft thuộc tổ chức cấu hình của họ", async ({ page }) => {
  const db = testDb();
  let draftId: string;
  try { draftId = (await db.query("SELECT id FROM script_drafts WHERE organization_id=$1 ORDER BY created_at DESC LIMIT 1", [testOrganizationId])).rows[0].id; }
  finally { await db.end(); }
  for (const role of ["teacher", "expert"]) {
    await login(page, role);
    await page.goto("/staff/scripts");
    await expect(page.getByRole("link", { name: "Hành trình qua tư liệu" }).first()).toBeVisible();
    await page.goto(`/staff/scripts/${draftId}`);
    await expect(page.getByRole("heading", { name: "Hành trình qua tư liệu" })).toBeVisible();
    await page.goto("/staff");
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await expect(page).toHaveURL(/\/login$/);
  }
});

test("validator giới hạn nguồn và từ chối đầu ra JSON sai hoặc nguồn giả", () => {
  expect(validateArticles([{title:"Tư liệu",url:"https://example.org/a",content:"Nội dung"}])).toBe(true);
  expect(validateArticles(Array.from({length:6},(_,i)=>({title:`Bài ${i}`,url:"https://example.org",content:"nội dung"})))).toBe(false);
  expect(validateArticles([{title:"Tư liệu",url:"javascript:alert(1)",content:"nội dung"}])).toBe(false);
  const valid = {schemaVersion:1,title:"Kịch bản",synopsis:"Tóm tắt",story:"Cốt truyện",tasks:[{title:"Nhiệm vụ",content:"Nội dung",question:"Câu hỏi",hints:[],sourceIds:["source-1"],unverifiedClaims:[]}],extensions:{}};
  expect(validateDraft(valid,new Set(["source-1"]))).not.toBeNull();
  expect(validateDraft(valid,new Set(["different-source"]))).toBeNull();
  expect(validateDraft({...valid,tasks:[]},new Set(["source-1"]))).toBeNull();
});
