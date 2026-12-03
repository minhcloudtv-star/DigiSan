import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { getDb } from "../db";
import { hashTripJoinCode, generateTripJoinCode } from "../trips/codes";
import { isTripId } from "../trips/schema";
import type { PoolClient } from "pg";

export const deviceCookie = "heritage_group_device";
export const admissionCookie = "heritage_join_ticket";
export const sessionCookie = "heritage_group_session";
export const invalidCode = "Mã không hợp lệ hoặc chuyến đi đã đóng.";
const joinable = "('planned','in_progress')";
const sha = (value: string) => createHash("sha256").update(value).digest("hex");
const token = () => randomBytes(32).toString("hex");
function sign(value: string) {
  const secret = process.env.TRIP_JOIN_CODE_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32)
    throw new Error("Thiếu khóa tham gia.");
  return createHmac("sha256", secret).update(value).digest("hex");
}

export async function transaction<T>(
  operation: (client: PoolClient) => Promise<T>,
) {
  const client = await getDb().connect();
  try {
    await client.query("BEGIN");
    const result = await operation(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function checkCode(raw: string, device: string, network: string) {
  return transaction(async (client) => {
    const keys = [sign("d:" + device), sign("n:" + network)];
    for (const key of [...keys].sort()) {
      await client.query(
        "SELECT pg_advisory_xact_lock(hashtextextended($1,0))",
        [key],
      );
    }
    await client.query(
      "DELETE FROM join_failures WHERE attempted_at <= now()-interval '10 minutes'",
    );
    const counts = await client.query<{ scope_hash: string; n: number }>(
      "SELECT scope_hash,count(*)::int AS n FROM join_failures WHERE scope_hash=ANY($1) GROUP BY scope_hash",
      [keys],
    );
    if (
      counts.rows.some((row) => row.n >= (row.scope_hash === keys[0] ? 5 : 100))
    ) {
      return { error: "Đã thử quá nhiều lần. Vui lòng thử lại sau 10 phút." };
    }
    let hash = "";
    if (/^[A-HJ-NP-Z2-9]{8}$/i.test(raw.trim())) hash = hashTripJoinCode(raw);
    const lookup = await client.query<{ id: string }>(
      `SELECT c.id FROM trip_join_codes c JOIN trips t ON t.id=c.trip_id
      WHERE c.code_hash=$1 AND c.revoked_at IS NULL AND t.status IN ${joinable}`,
      [hash],
    );
    if (!lookup.rowCount) {
      await client.query(
        "INSERT INTO join_failures(scope_hash) SELECT unnest($1::text[])",
        [keys],
      );
      return { error: invalidCode };
    }
    const data = [lookup.rows[0].id, Date.now() + 600_000, device].join(".");
    return { ticket: data + "." + sign(data) };
  });
}

function decodeTicket(ticket: string, device: string) {
  const [code, until, binding, mac, ...rest] = ticket.split(".");
  if (
    rest.length ||
    !isTripId(code || "") ||
    !/^\d{13}$/.test(until) ||
    Number(until) <= Date.now() ||
    binding !== device ||
    !/^[a-f0-9]{64}$/.test(mac || "")
  )
    return null;
  return timingSafeEqual(
    Buffer.from(mac, "hex"),
    Buffer.from(sign([code, until, binding].join(".")), "hex"),
  )
    ? code
    : null;
}
export async function groupOptions(ticket: string, device: string) {
  const id = decodeTicket(ticket, device);
  if (!id) return [];
  return (
    await getDb().query<{
      id: string;
      name: string;
      trip: string;
      occupied: boolean;
      capacity: number;
    }>(
      `
    SELECT g.id,g.name,t.name AS trip,d.group_id IS NOT NULL AS occupied,t.max_group_size AS capacity
    FROM trip_join_codes c JOIN trips t ON t.id=c.trip_id JOIN trip_groups g ON g.trip_id=t.id
    LEFT JOIN group_devices d ON d.group_id=g.id WHERE c.id=$1 AND c.revoked_at IS NULL
    AND t.status IN ${joinable} ORDER BY g.name`,
      [id],
    )
  ).rows;
}

export async function claimGroup(
  ticket: string,
  device: string,
  groupId: string,
  recovery: string,
  size: number,
) {
  const code = decodeTicket(ticket, device);
  if (!code || !isTripId(groupId) || !Number.isSafeInteger(size) || size < 1)
    return null;
  return transaction(async (client) => {
    const ok = await client.query(
      `SELECT g.id FROM trips t JOIN trip_join_codes c ON c.trip_id=t.id
      JOIN trip_groups g ON g.trip_id=t.id WHERE c.id=$1 AND g.id=$2 AND c.revoked_at IS NULL
      AND t.status IN ${joinable} AND t.max_group_size >= $3 FOR UPDATE OF t,c,g`,
      [code, groupId, size],
    );
    if (!ok.rowCount) return null;
    const session = token();
    const result = await client.query(
      `INSERT INTO group_devices(group_id,session_hash,participant_count) VALUES ($1,$2,$4)
      ON CONFLICT (group_id) DO UPDATE SET session_hash=EXCLUDED.session_hash,recovery_hash=NULL,recovery_until=NULL
      WHERE group_devices.recovery_hash=$3 AND group_devices.recovery_until>now() RETURNING group_id`,
      [
        groupId,
        sha(session),
        sign("recovery:" + groupId + ":" + recovery.trim().toUpperCase()),
        size,
      ],
    );
    return result.rowCount ? session : null;
  });
}

export async function issueRecovery(
  trip: string,
  group: string,
  account: { role: string; email: string; organizationId?: string | null },
) {
  if (!isTripId(trip) || !isTripId(group)) return null;
  const code = generateTripJoinCode() + generateTripJoinCode();
  const result = await getDb().query(
    `UPDATE group_devices d SET recovery_hash=$3,recovery_until=now()+interval '10 minutes'
    FROM trip_groups g JOIN trips t ON t.id=g.trip_id WHERE d.group_id=g.id AND g.id=$1 AND t.id=$2
    AND t.status IN ${joinable} AND ($4='admin' OR ($4='teacher' AND t.created_by_email=$5 AND t.organization_id=$6))`,
    [
      group,
      trip,
      sign("recovery:" + group + ":" + code),
      account.role,
      account.email,
      account.organizationId,
    ],
  );
  return result.rowCount ? code : null;
}
