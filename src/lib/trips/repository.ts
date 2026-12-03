import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { getDb } from "../db";
import { calculateActivityHash, calculateHistoryHash, isDraftReadyForTrip, type ReviewSource } from "../scripts/review";
import type { DraftOutput } from "../scripts/schema";
import { generateTripJoinCode, hashTripJoinCode } from "./codes";
import { canTransitionTripStatus, isTripId, validateTripFields, validateTripGroupName, type TripStatus } from "./schema";

export type TripAccount = { email: string; role: "admin" | "teacher" | "expert"; organizationId: string | null };
export class TripError extends Error {}

type TripRow = {
  id: string;
  organizationId: string;
  organizationName: string;
  classId: string;
  className: string;
  scriptDraftId: string;
  scriptTitle: string;
  createdByEmail: string;
  name: string;
  scheduledAt: Date | null;
  status: TripStatus;
  maxGroupSize: number;
  scriptHistoryRevision: number;
  scriptHistoryHash: string;
  scriptActivityHash: string;
  scriptSnapshot: DraftOutput;
  sourceSnapshot: ReviewSource[];
  createdAt: Date;
  updatedAt: Date;
  startedAt: Date | null;
  completedAt: Date | null;
};

type TripOptions = { organizationId: string; classes: Array<{ id: string; name: string }>; scripts: Array<{ id: string; title: string }> };

function canCreateTrips(account: TripAccount) { return account.role === "admin" || (account.role === "teacher" && !!account.organizationId); }
function tripVisibilitySql(account: TripAccount) {
  if (account.role === "admin") return { where: "TRUE", values: [] as string[] };
  if (account.role === "teacher" && account.organizationId) return { where: "t.created_by_email=$1 AND t.organization_id=$2", values: [account.email, account.organizationId] };
  throw new TripError("Không có quyền truy cập chuyến đi.");
}

function ensureCanManageTrip(account: TripAccount, trip: Pick<TripRow, "createdByEmail" | "organizationId">) {
  if (account.role === "admin") return;
  if (account.role !== "teacher" || account.email !== trip.createdByEmail || account.organizationId !== trip.organizationId) {
    throw new TripError("Không có quyền sửa chuyến đi này.");
  }
}

export async function listTripOptions(organizationId: string, account: TripAccount): Promise<TripOptions> {
  if (!canCreateTrips(account) || (account.role === "teacher" && account.organizationId !== organizationId)) {
    throw new TripError("Không có quyền tạo chuyến đi trong tổ chức này.");
  }
  const db = getDb();
  const org = await db.query<{ id: string }>("SELECT id FROM organizations WHERE id=$1", [organizationId]);
  if (!org.rowCount) throw new TripError("Không tìm thấy tổ chức.");

  const classes = (await db.query<{ id: string; name: string }>(
    "SELECT id, name FROM classes WHERE organization_id=$1 ORDER BY name, id", [organizationId],
  )).rows;
  const drafts = (await db.query<{ id: string; title: string }>(
    "SELECT id, title FROM script_drafts WHERE organization_id=$1 AND review_status='fully_approved' ORDER BY title, id", [organizationId],
  )).rows;
  const scripts: TripOptions["scripts"] = [];
  for (const draft of drafts) if (await isDraftReadyForTrip(draft.id)) scripts.push(draft);
  return { organizationId, classes, scripts };
}

export async function listTripOrganizations(account: TripAccount) {
  if (account.role !== "admin") throw new TripError("Chỉ admin được chọn tổ chức.");
  return (await getDb().query<{ id: string; name: string }>("SELECT id, name FROM organizations ORDER BY name, id")).rows;
}

async function loadScriptSnapshot(client: PoolClient, scriptDraftId: string, organizationId: string) {
  const draft = (await client.query<{ id: string; organizationId: string; title: string; content: DraftOutput; historyRevision: number; reviewStatus: string }>(
    `SELECT id, organization_id AS "organizationId", title, content,
      history_revision AS "historyRevision", review_status AS "reviewStatus"
     FROM script_drafts WHERE id=$1 FOR SHARE`, [scriptDraftId],
  )).rows[0];
  if (!draft || draft.organizationId !== organizationId || draft.reviewStatus !== "fully_approved") {
    throw new TripError("Kịch bản không thuộc tổ chức hoặc chưa qua đủ hai bước duyệt.");
  }
  const sources = (await client.query<ReviewSource>(
    `SELECT doc.id, COALESCE(doc.title, doc.filename) AS title,
      COALESCE(doc.source_url, '') AS url, doc.content
     FROM script_draft_sources link JOIN documents doc ON doc.id=link.document_id
     WHERE link.draft_id=$1 ORDER BY doc.id FOR SHARE OF doc`, [scriptDraftId],
  )).rows;
  return {
    draft,
    sources,
    historyHash: calculateHistoryHash(draft.content, sources),
    activityHash: calculateActivityHash(draft.content),
  };
}

async function createJoinCode(client: PoolClient, tripId: string, email: string) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateTripJoinCode();
    const codeHash = hashTripJoinCode(code);
    await client.query("SAVEPOINT new_trip_join_code");
    try {
      await client.query(
        "INSERT INTO trip_join_codes(id,trip_id,code_hash,created_by_email) VALUES($1,$2,$3,$4)",
        [randomUUID(), tripId, codeHash, email],
      );
      await client.query("RELEASE SAVEPOINT new_trip_join_code");
      return code;
    } catch (error) {
      await client.query("ROLLBACK TO SAVEPOINT new_trip_join_code");
      await client.query("RELEASE SAVEPOINT new_trip_join_code");
      if ((error as { code?: string }).code !== "23505") throw error;
    }
  }
  throw new TripError("Không tạo được mã tham gia duy nhất. Hãy thử lại.");
}

export async function createTrip(input: {
  organizationId: string;
  classId: string;
  scriptDraftId: string;
  name: string;
  maxGroupSize: number;
  scheduledAt: string;
}, account: TripAccount) {
  if (!canCreateTrips(account)) throw new TripError("Không có quyền tạo chuyến đi.");
  if (account.role === "teacher" && account.organizationId !== input.organizationId) throw new TripError("Không có quyền tạo chuyến đi trong tổ chức này.");
  if (!isTripId(input.classId) || !isTripId(input.scriptDraftId)) throw new TripError("Lớp hoặc kịch bản không hợp lệ.");
  const fields = validateTripFields(input);
  const client = await getDb().connect();
  const tripId = randomUUID();
  try {
    await client.query("BEGIN");
    const schoolClass = (await client.query<{ id: string }>(
      "SELECT id FROM classes WHERE id=$1 AND organization_id=$2 FOR SHARE", [input.classId, input.organizationId],
    )).rows[0];
    if (!schoolClass) throw new TripError("Lớp không thuộc tổ chức đã chọn.");
    if (!(await isDraftReadyForTrip(input.scriptDraftId, client))) throw new TripError("Chỉ dùng được kịch bản đã qua đủ hai bước duyệt.");
    const snapshot = await loadScriptSnapshot(client, input.scriptDraftId, input.organizationId);
    const sourceIds = snapshot.sources.map((source) => source.id);
    if (snapshot.draft.content.tasks.some((task) => task.sourceIds.some((id) => !sourceIds.includes(id)))) {
      throw new TripError("Nguồn của kịch bản không còn đầy đủ; chưa thể tạo chuyến đi.");
    }
    await client.query(
      `INSERT INTO trips(id,organization_id,class_id,script_draft_id,created_by_email,name,scheduled_at,
        max_group_size,script_history_revision,script_history_hash,script_activity_hash,script_snapshot,source_snapshot)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [tripId, input.organizationId, input.classId, input.scriptDraftId, account.email, fields.name,
        fields.scheduledAt, fields.maxGroupSize, snapshot.draft.historyRevision, snapshot.historyHash,
        snapshot.activityHash, JSON.stringify(snapshot.draft.content), JSON.stringify(snapshot.sources)],
    );
    const joinCode = await createJoinCode(client, tripId, account.email);
    await client.query("COMMIT");
    return { id: tripId, joinCode };
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error instanceof TripError) throw error;
    if (error instanceof Error && error.message.includes("TRIP_JOIN_CODE_SECRET")) throw new TripError(error.message);
    throw new TripError("Không thể tạo chuyến đi.");
  } finally { client.release(); }
}

const tripSelect = `SELECT t.id, t.organization_id AS "organizationId", o.name AS "organizationName",
  t.class_id AS "classId", c.name AS "className", t.script_draft_id AS "scriptDraftId",
  t.script_snapshot->>'title' AS "scriptTitle", t.created_by_email AS "createdByEmail", t.name,
  t.scheduled_at AS "scheduledAt", t.status, t.max_group_size AS "maxGroupSize",
  t.script_history_revision AS "scriptHistoryRevision", t.script_history_hash AS "scriptHistoryHash",
  t.script_activity_hash AS "scriptActivityHash", t.script_snapshot AS "scriptSnapshot",
  t.source_snapshot AS "sourceSnapshot", t.created_at AS "createdAt", t.updated_at AS "updatedAt",
  t.started_at AS "startedAt", t.completed_at AS "completedAt"
  FROM trips t JOIN organizations o ON o.id=t.organization_id JOIN classes c ON c.id=t.class_id`;

export async function listTrips(account: TripAccount) {
  const visibility = tripVisibilitySql(account);
  return (await getDb().query<TripRow>(
    `${tripSelect} WHERE ${visibility.where} ORDER BY t.scheduled_at DESC NULLS LAST, t.created_at DESC`, visibility.values,
  )).rows;
}

async function loadTrip(client: PoolClient, id: string, account: TripAccount, forUpdate = false) {
  const visibility = tripVisibilitySql(account);
  const result = await client.query<TripRow>(
    `${tripSelect} WHERE t.id=$${visibility.values.length + 1} AND (${visibility.where})${forUpdate ? " FOR UPDATE OF t" : ""}`,
    [...visibility.values, id],
  );
  return result.rows[0] ?? null;
}

export async function getTrip(id: string, account: TripAccount) {
  if (!isTripId(id)) return null;
  const visibility = tripVisibilitySql(account);
  const trip = (await getDb().query<TripRow>(
    `${tripSelect} WHERE t.id=$${visibility.values.length + 1} AND (${visibility.where})`, [...visibility.values, id],
  )).rows[0];
  if (!trip) return null;
  const [groups, codes] = await Promise.all([
    getDb().query<{ id: string; name: string; createdAt: Date }>("SELECT id,name,created_at AS \"createdAt\" FROM trip_groups WHERE trip_id=$1 ORDER BY created_at,id", [id]),
    getDb().query<{ createdAt: Date; revokedAt: Date | null }>("SELECT created_at AS \"createdAt\",revoked_at AS \"revokedAt\" FROM trip_join_codes WHERE trip_id=$1 ORDER BY created_at DESC,id DESC", [id]),
  ]);
  return { ...trip, groups: groups.rows, joinCodes: codes.rows };
}

export async function updateTrip(input: {
  id: string; classId: string; scriptDraftId: string; name: string; maxGroupSize: number; scheduledAt: string;
}, account: TripAccount) {
  if (!isTripId(input.id) || !isTripId(input.classId) || !isTripId(input.scriptDraftId)) throw new TripError("Thông tin chuyến đi không hợp lệ.");
  const fields = validateTripFields(input);
  const client = await getDb().connect();
  try {
    await client.query("BEGIN");
    const trip = await loadTrip(client, input.id, account, true);
    if (!trip) throw new TripError("Không tìm thấy chuyến đi hoặc bạn không có quyền xem.");
    ensureCanManageTrip(account, trip);
    if (!["draft", "planned"].includes(trip.status)) throw new TripError("Không thể sửa chuyến đi đã bắt đầu hoặc đã kết thúc.");
    const schoolClass = (await client.query<{ id: string }>(
      "SELECT id FROM classes WHERE id=$1 AND organization_id=$2 FOR SHARE", [input.classId, trip.organizationId],
    )).rows[0];
    if (!schoolClass) throw new TripError("Lớp không thuộc tổ chức của chuyến đi.");
    if (!(await isDraftReadyForTrip(input.scriptDraftId, client))) throw new TripError("Chỉ dùng được kịch bản đã qua đủ hai bước duyệt.");
    const snapshot = await loadScriptSnapshot(client, input.scriptDraftId, trip.organizationId);
    const sourceIds = snapshot.sources.map((source) => source.id);
    if (snapshot.draft.content.tasks.some((task) => task.sourceIds.some((id) => !sourceIds.includes(id)))) throw new TripError("Nguồn của kịch bản không còn đầy đủ.");
    await client.query(
      `UPDATE trips SET class_id=$2,script_draft_id=$3,name=$4,scheduled_at=$5,max_group_size=$6,
        script_history_revision=$7,script_history_hash=$8,script_activity_hash=$9,script_snapshot=$10,source_snapshot=$11
       WHERE id=$1`,
      [input.id, input.classId, input.scriptDraftId, fields.name, fields.scheduledAt, fields.maxGroupSize,
        snapshot.draft.historyRevision, snapshot.historyHash, snapshot.activityHash,
        JSON.stringify(snapshot.draft.content), JSON.stringify(snapshot.sources)],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error instanceof TripError) throw error;
    throw new TripError("Không thể cập nhật chuyến đi.");
  } finally { client.release(); }
}

export async function addTripGroup(tripId: string, nameInput: string, account: TripAccount) {
  if (!isTripId(tripId)) throw new TripError("Chuyến đi không hợp lệ.");
  const name = validateTripGroupName(nameInput);
  const client = await getDb().connect();
  try {
    await client.query("BEGIN");
    const trip = await loadTrip(client, tripId, account, true);
    if (!trip) throw new TripError("Không tìm thấy chuyến đi hoặc bạn không có quyền xem.");
    ensureCanManageTrip(account, trip);
    if (!["draft", "planned"].includes(trip.status)) throw new TripError("Chỉ thêm nhóm trước khi chuyến đi bắt đầu.");
    await client.query("INSERT INTO trip_groups(id,trip_id,name) VALUES($1,$2,$3)", [randomUUID(), tripId, name]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if ((error as { code?: string }).code === "23505") throw new TripError("Tên nhóm đã có trong chuyến đi này.");
    if (error instanceof TripError) throw error;
    throw new TripError("Không thể thêm nhóm.");
  } finally { client.release(); }
}

export async function removeTripGroup(tripId: string, groupId: string, account: TripAccount) {
  if (!isTripId(tripId) || !isTripId(groupId)) throw new TripError("Nhóm không hợp lệ.");
  const client = await getDb().connect();
  try {
    await client.query("BEGIN");
    const trip = await loadTrip(client, tripId, account, true);
    if (!trip) throw new TripError("Không tìm thấy chuyến đi hoặc bạn không có quyền xem.");
    ensureCanManageTrip(account, trip);
    if (!["draft", "planned"].includes(trip.status)) throw new TripError("Chỉ xóa nhóm trước khi chuyến đi bắt đầu.");
    await client.query("DELETE FROM trip_groups WHERE id=$1 AND trip_id=$2", [groupId, tripId]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error instanceof TripError) throw error;
    throw new TripError("Không thể xóa nhóm.");
  } finally { client.release(); }
}

export async function rotateTripJoinCode(tripId: string, account: TripAccount) {
  if (!isTripId(tripId)) throw new TripError("Chuyến đi không hợp lệ.");
  const client = await getDb().connect();
  try {
    await client.query("BEGIN");
    const trip = await loadTrip(client, tripId, account, true);
    if (!trip) throw new TripError("Không tìm thấy chuyến đi hoặc bạn không có quyền xem.");
    ensureCanManageTrip(account, trip);
    if (["completed", "cancelled"].includes(trip.status)) throw new TripError("Không thể cấp mã cho chuyến đi đã kết thúc.");
    await client.query("UPDATE trip_join_codes SET revoked_at=now() WHERE trip_id=$1 AND revoked_at IS NULL", [tripId]);
    const joinCode = await createJoinCode(client, tripId, account.email);
    await client.query("COMMIT");
    return joinCode;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error instanceof TripError) throw error;
    if (error instanceof Error && error.message.includes("TRIP_JOIN_CODE_SECRET")) throw new TripError(error.message);
    throw new TripError("Không thể cấp lại mã tham gia.");
  } finally { client.release(); }
}

export async function changeTripStatus(tripId: string, nextStatus: "planned" | "in_progress" | "completed" | "cancelled", account: TripAccount) {
  if (!isTripId(tripId)) throw new TripError("Chuyến đi không hợp lệ.");
  const client = await getDb().connect();
  try {
    await client.query("BEGIN");
    const trip = await loadTrip(client, tripId, account, true);
    if (!trip) throw new TripError("Không tìm thấy chuyến đi hoặc bạn không có quyền xem.");
    ensureCanManageTrip(account, trip);
    if (!canTransitionTripStatus(trip.status, nextStatus)) throw new TripError(`Không thể chuyển trạng thái ${trip.status} sang ${nextStatus}.`);
    if (nextStatus === "in_progress") {
      const groups = await client.query("SELECT 1 FROM trip_groups WHERE trip_id=$1 LIMIT 1", [tripId]);
      if (!groups.rowCount) throw new TripError("Cần tạo ít nhất một nhóm trước khi bắt đầu chuyến đi.");
      if (!(await isDraftReadyForTrip(trip.scriptDraftId, client))) throw new TripError("Kịch bản không còn đủ điều kiện sử dụng.");
      if (trip.scriptSnapshot.extensions.journeyId) {
        const configured=await client.query("SELECT stage FROM trip_checkpoints WHERE trip_id=$1 AND draft_id=$2 AND activity_hash=$3",
          [tripId,trip.scriptDraftId,trip.scriptActivityHash]);
        if(configured.rowCount!==trip.scriptSnapshot.tasks.length)throw new TripError("Cần cấu hình đủ điểm GPS của tuyến trước khi bắt đầu.");
      }
      const snapshot = await loadScriptSnapshot(client, trip.scriptDraftId, trip.organizationId);
      if (snapshot.draft.historyRevision !== trip.scriptHistoryRevision || snapshot.historyHash !== trip.scriptHistoryHash ||
          snapshot.activityHash !== trip.scriptActivityHash || JSON.stringify(snapshot.draft.content) !== JSON.stringify(trip.scriptSnapshot)) {
        throw new TripError("Phiên bản kịch bản đã ghim không còn khớp với bản đã duyệt. Hãy cập nhật chuyến đi trước khi bắt đầu.");
      }
    }
    const timestamp = nextStatus === "in_progress" ? "started_at=now()" : nextStatus === "completed" ? "completed_at=now()" : "updated_at=now()";
    await client.query(`UPDATE trips SET status=$2,${timestamp} WHERE id=$1`, [tripId, nextStatus]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    if (error instanceof TripError) throw error;
    throw new TripError("Không thể cập nhật trạng thái chuyến đi.");
  } finally { client.release(); }
}
