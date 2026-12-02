import type { PoolClient } from "pg";
import { createHash } from "node:crypto";
import { getDb } from "../db";
import { transaction } from "../participation/access";
import type { DraftOutput } from "../scripts/schema";
import type { ReviewSource } from "../scripts/review";
import type { TripAccount } from "../trips/repository";
import { isTripId } from "../trips/schema";
import {
  checkPosition,
  validPosition,
  type Checkpoint,
  type Position,
} from "./gps";
import { answerFromSources } from "./tutor";

export class LearningError extends Error {}
function fail(text: string): never {
  throw new LearningError(text);
}
export type Work = {
  stage: number;
  answer: string | null;
  score: number | null;
  checked_at: Date;
  submitted_at: Date | null;
};
type Message = {
  kind: "hint" | "tutor";
  question: string | null;
  response: string;
  source_id: string | null;
  stage: number;
};
type Scope = {
  groupId: string;
  name: string;
  tripId: string;
  tripName: string;
  completedAt: Date | null;
  status: string;
  script: DraftOutput;
  sources: ReviewSource[];
};
const ownership =
  "($2='admin' OR ($2='teacher' AND t.created_by_email=$3 AND t.organization_id=$4))";
const retained =
  "(t.status NOT IN ('completed','cancelled') OR COALESCE(t.completed_at,t.updated_at)>now()-interval '90 days')";
export async function purgeExpired() {
  // One deletion per expired group removes the session, submissions and interactions together.
  return getDb().query(`DELETE FROM group_devices d USING trip_groups g,trips t
    WHERE d.group_id=g.id AND g.trip_id=t.id AND NOT ${retained}`);
}
async function scope(client: PoolClient, session: string, lock = false) {
  if (!/^[a-f0-9]{64}$/.test(session)) fail("Phiên nhóm không còn hiệu lực.");
  const row = (
    await client.query<Scope>(
      `SELECT g.id AS "groupId",g.name,t.id AS "tripId",t.name AS "tripName",t.status,t.completed_at AS "completedAt",
    t.script_snapshot AS script,t.source_snapshot AS sources FROM trips t JOIN trip_groups g ON t.id=g.trip_id
    JOIN group_devices d ON d.group_id=g.id WHERE d.session_hash=$1 AND t.status<>'cancelled' AND ${retained}
    ${lock ? "FOR SHARE OF t FOR UPDATE OF d" : ""}`,
      [createHash("sha256").update(session).digest("hex")],
    )
  ).rows[0];
  if (!row) fail("Phiên nhóm không còn hiệu lực.");
  return row;
}
export async function loadLearning(session: string) {
  return transaction(async (client) => {
    const group = await scope(client, session, true);
    const work = (
      await client.query<Work>(
        "SELECT stage,answer,score,checked_at,submitted_at FROM group_work WHERE group_id=$1 ORDER BY stage",
        [group.groupId],
      )
    ).rows;
    const messages = (
      await client.query<Message>(
        "SELECT kind,question,response,source_id,stage FROM group_interactions WHERE group_id=$1 ORDER BY id",
        [group.groupId],
      )
    ).rows;
    return { group, work, messages };
  });
}
async function currentStage(
  client: PoolClient,
  session: string,
  stage: number,
) {
  const group = await scope(client, session, true);
  if (group.status !== "in_progress") fail("Chuyến đi chưa mở hoạt động.");
  if (!Number.isInteger(stage) || stage < 0 || !group.script.tasks[stage])
    fail("Chặng không hợp lệ.");
  const previous = await client.query(
    "SELECT stage FROM group_work WHERE group_id=$1 AND submitted_at IS NOT NULL ORDER BY stage",
    [group.groupId],
  );
  if (previous.rowCount !== stage) fail("Hãy thực hiện đúng thứ tự chặng.");
  return group;
}
export async function checkIn(
  session: string,
  stage: number,
  fix: Position & { accuracy: number; timestamp: number },
) {
  await transaction(async (client) => {
    const group = await currentStage(client, session, stage);
    if (process.env.NODE_ENV !== "development") {
      const target = (
        await client.query<Checkpoint>(
          `SELECT latitude,longitude,radius FROM trip_checkpoints p JOIN trips t ON t.id=p.trip_id
        WHERE p.trip_id=$1 AND stage=$2 AND p.draft_id=t.script_draft_id AND p.activity_hash=t.script_activity_hash`,
          [group.tripId, stage],
        )
      ).rows[0];
      if (!target) fail("Giáo viên chưa cấu hình điểm GPS cho chặng này.");
      const error = checkPosition(target, fix);
      if (error) fail(error);
    }
    await client.query(
      "INSERT INTO group_work(group_id,stage) VALUES($1,$2) ON CONFLICT DO NOTHING",
      [group.groupId, stage],
    );
  });
}
async function atPoint(client: PoolClient, session: string, stage: number) {
  const group = await currentStage(client, session, stage);
  const check = await client.query(
    "SELECT 1 FROM group_work WHERE group_id=$1 AND stage=$2",
    [group.groupId, stage],
  );
  if (!check.rowCount) fail("Cần xác nhận vị trí trước khi mở nhiệm vụ.");
  return group;
}
export async function submitAnswer(
  session: string,
  stage: number,
  value: string,
) {
  const answer = value.trim();
  if (answer.length > 4000) fail("Câu trả lời cần từ 1 đến 4.000 ký tự.");
  await transaction(async (client) => {
    const g = await atPoint(client, session, stage);
    if (!answer && g.script.extensions.journeyId !== "J04")
      fail("Hãy nhập câu trả lời của nhóm.");
    await client.query(
      "UPDATE group_work SET answer=$3,submitted_at=now() WHERE group_id=$1 AND stage=$2",
      [g.groupId, stage, answer || "Nhóm đã dành thời gian tưởng niệm."],
    );
  });
}
export async function hint(session: string, stage: number) {
  await transaction(async (client) => {
    const g = await atPoint(client, session, stage);
    const count = await client.query(
      "SELECT 1 FROM group_interactions WHERE group_id=$1 AND stage=$2 AND kind='hint'",
      [g.groupId, stage],
    );
    const next = g.script.tasks[stage].hints[count.rowCount ?? 0];
    if (!next) fail("Nhóm đã xem hết gợi ý được duyệt.");
    await client.query(
      "INSERT INTO group_interactions(group_id,stage,kind,response) VALUES($1,$2,'hint',$3)",
      [g.groupId, stage, next],
    );
  });
}
export async function askTutor(session: string, stage: number, input: string) {
  const question = input.trim();
  if (!question || question.length > 500)
    fail("Câu hỏi cần từ 1 đến 500 ký tự.");
  const group = await transaction((client) => atPoint(client, session, stage));
  const allowed = group.script.tasks[stage].sourceIds;
  const answer = await answerFromSources(
    question,
    group.sources.filter((s) => allowed.includes(s.id)),
  );
  await transaction(async (client) => {
    const g = await atPoint(client, session, stage);
    await client.query(
      "INSERT INTO group_interactions(group_id,stage,kind,question,response,source_id) VALUES($1,$2,'tutor',$3,$4,$5)",
      [g.groupId, stage, question, answer.reply, answer.sourceId],
    );
  });
}
export async function configurePoint(
  trip: string,
  stage: number,
  point: Checkpoint,
  account: TripAccount,
) {
  if (
    !isTripId(trip) ||
    !Number.isInteger(stage) ||
    stage < 0 ||
    !validPosition(point) ||
    !Number.isInteger(point.radius) ||
    point.radius < 1 ||
    point.radius > 1000
  )
    fail("Tọa độ hoặc bán kính không hợp lệ.");
  await transaction(async (client) => {
    const row = (
      await client.query<{
        script_draft_id: string;
        script_activity_hash: string;
        script_snapshot: DraftOutput;
      }>(
        `SELECT script_draft_id,script_activity_hash,script_snapshot FROM trips t
      WHERE t.id=$1 AND ${ownership} AND (t.status IN ('draft','planned') OR (t.status='in_progress' AND NOT EXISTS(SELECT 1 FROM trip_checkpoints cp WHERE cp.trip_id=t.id AND cp.stage=$5 AND cp.activity_hash=t.script_activity_hash AND cp.draft_id=t.script_draft_id))) FOR UPDATE`,
        [trip, account.role, account.email, account.organizationId, stage],
      )
    ).rows[0];
    if (!row?.script_snapshot.tasks[stage])
      fail("Không thể cấu hình chặng của chuyến đi.");
    await client.query(
      `INSERT INTO trip_checkpoints(trip_id,stage,draft_id,activity_hash,latitude,longitude,radius)
      VALUES($1,$2,$3,$4,$5,$6,$7) ON CONFLICT(trip_id,stage) DO UPDATE SET draft_id=EXCLUDED.draft_id,
      activity_hash=EXCLUDED.activity_hash,latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,radius=EXCLUDED.radius`,
      [
        trip,
        stage,
        row.script_draft_id,
        row.script_activity_hash,
        point.latitude,
        point.longitude,
        point.radius,
      ],
    );
  });
}
export async function grade(
  trip: string,
  group: string,
  stage: number,
  score: number,
  account: TripAccount,
) {
  if (
    !isTripId(trip) ||
    !isTripId(group) ||
    !Number.isInteger(score) ||
    score < 0 ||
    score > 10 ||
    !Number.isInteger(stage)
  )
    fail("Điểm phải là số nguyên từ 0 đến 10.");
  const result = await getDb().query(
    `UPDATE group_work w SET score=$7,graded_by=$3 FROM trips t JOIN trip_groups g ON t.id=g.trip_id
   WHERE t.id=$1 AND ${ownership} AND ${retained} AND g.id=$5 AND w.group_id=g.id AND w.stage=$6 AND w.submitted_at IS NOT NULL
   AND t.status IN ('in_progress','completed') AND COALESCE(t.script_snapshot->'extensions'->>'journeyId','')<>'J04'`,
    [
      trip,
      account.role,
      account.email,
      account.organizationId,
      group,
      stage,
      score,
    ],
  );
  if (!result.rowCount) fail("Không thể chấm bài này.");
}

export async function learningReport(trip: string, account: TripAccount) {
  if (!isTripId(trip)) return null;
  return transaction(async (client) => {
    const params = [trip, account.role, account.email, account.organizationId];
    const t = (
      await client.query<{
        name: string;
        status: string;
        script_snapshot: DraftOutput;
        available: boolean;
      }>(
        `
     SELECT t.name,t.status,t.script_snapshot,${retained} AS available FROM trips t WHERE t.id=$1 AND ${ownership} FOR SHARE`,
        params,
      )
    ).rows[0];
    if (!t) return null;
    const points = (
      await client.query<Checkpoint & { stage: number }>(
        `SELECT p.stage,p.latitude,p.longitude,p.radius FROM trip_checkpoints p
     JOIN trips t ON t.id=p.trip_id WHERE p.trip_id=$1 AND p.activity_hash=t.script_activity_hash AND p.draft_id=t.script_draft_id ORDER BY stage`,
        [trip],
      )
    ).rows;
    const groups = (
      await client.query<{ id: string; name: string }>(
        "SELECT id,name FROM trip_groups WHERE trip_id=$1 ORDER BY name",
        [trip],
      )
    ).rows;
    const work = t.available
      ? (
          await client.query<Work & { group_id: string }>(
            `SELECT w.* FROM group_work w JOIN trip_groups g ON g.id=w.group_id WHERE g.trip_id=$1 ORDER BY w.stage`,
            [trip],
          )
        ).rows
      : [];
    const messages = t.available
      ? (
          await client.query<Message & { group_id: string }>(
            `SELECT i.* FROM group_interactions i JOIN trip_groups g ON g.id=i.group_id WHERE g.trip_id=$1 ORDER BY i.id`,
            [trip],
          )
        ).rows
      : [];
    return { trip: t, points, groups, work, messages };
  });
}
