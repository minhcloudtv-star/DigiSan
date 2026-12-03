import { createHmac, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import pg from "pg";

const fixture = JSON.parse(await readFile(new URL("./fixtures/thanh-co.json", import.meta.url)));
const url = new URL(process.env.DATABASE_URL);
if (process.env.NODE_ENV === "production" || !["db", "localhost", "127.0.0.1"].includes(url.hostname) || url.pathname !== "/heritage") {
  throw new Error("Chỉ nạp dữ liệu thực hành vào PostgreSQL local /heritage.");
}
const db = new pg.Client({ connectionString: url.href });
await db.connect();
// All table and column names come from the bundled fixture.
async function insert(table, row) {
  const columns = Object.keys(row);
  const values = Object.values(row).map(value => Array.isArray(value) ? JSON.stringify(value) : value);
  await db.query(`INSERT INTO ${table} (${columns.join(",")}) VALUES (${columns.map((_, i) => "$" + (i + 1)).join(",")})`, values);
}
const live = fixture.trips.find(t => t.status === "in_progress");
const secret = process.env.TRIP_JOIN_CODE_SECRET;
if (!secret || Buffer.byteLength(secret) < 32) throw new Error("Thiếu khóa mã tham gia.");
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const bytes = createHmac("sha256", secret).update("local-class:" + live.id).digest();
const code = Array.from(bytes.subarray(0, 8), byte => alphabet[byte % alphabet.length]).join("");
const codeHash = createHmac("sha256", secret).update(code).digest("hex");
try {
  await db.query("BEGIN");
  await db.query("SELECT pg_advisory_xact_lock(73004)");
  const exists = await db.query("SELECT id FROM trips WHERE id=$1", [live.id]);
  if (!exists.rowCount) {
    for (const table of ["organizations", "teachers", "classes", "documents"]) {
      for (const row of fixture[table]) await insert(table, row);
    }
    const draft = fixture.script_drafts[0];
    await insert("script_drafts", { ...draft, review_status: "pending_expert_review" });
    for (const row of fixture.script_draft_sources) await insert("script_draft_sources", row);
    for (const review of fixture.script_review_events) {
      if (review.stage === "teacher") await db.query("UPDATE script_drafts SET review_status='pending_teacher_review' WHERE id=$1", [draft.id]);
      await insert("script_review_events", review);
    }
    const sources = fixture.documents.map(({id, title, source_url: url, content}) => ({id, title, url, content}));
    for (const trip of fixture.trips) {
      await insert("trips", { ...trip, status: "planned", script_snapshot: draft.content, source_snapshot: sources });
      for (const group of fixture.trip_groups.filter(g => g.trip_id === trip.id)) await insert("trip_groups", group);
      for (const [stage] of draft.content.tasks.entries()) {
        await insert("trip_checkpoints", {trip_id: trip.id, stage, draft_id: draft.id, activity_hash: trip.script_activity_hash, latitude: 16.75, longitude: 107.18, radius: 100});
      }
      await db.query("UPDATE trips SET status='in_progress', started_at=now() WHERE id=$1", [trip.id]);
      if (trip.status === "completed") await db.query("UPDATE trips SET status='completed', completed_at=now() WHERE id=$1", [trip.id]);
    }
    for (const groupId of new Set(fixture.group_work.map(w => w.group_id))) {
      await insert("group_devices", {group_id: groupId, participant_count: 4});
    }
    for (const row of fixture.group_work) await insert("group_work", {...row, submitted_at: new Date()});
    for (const row of fixture.group_interactions) await insert("group_interactions", row);
    await insert("trip_join_codes", {id: randomUUID(), trip_id: live.id, code_hash: codeHash, created_by_email: live.created_by_email});
  }
  const active = await db.query("SELECT 1 FROM trip_join_codes WHERE trip_id=$1 AND code_hash=$2 AND revoked_at IS NULL", [live.id,codeHash]);
  await db.query("COMMIT");
  console.log(active.rowCount ? "Mã tham gia: " + code : "Chuyến đã có dữ liệu. Dùng mã đang có hoặc cấp lại trong trang quản lý chuyến.");
} catch (error) {
  await db.query("ROLLBACK");
  throw error;
} finally {
  await db.end();
}
