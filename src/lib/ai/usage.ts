import { randomUUID } from "node:crypto";
import { getDb } from "@/lib/db";

const MAX_RESERVED_COST_USD = 0.0138;
const configuredBudget = Number(process.env.AI_MONTHLY_BUDGET_USD || "5");
export const AI_MONTHLY_BUDGET_USD = Number.isFinite(configuredBudget) && configuredBudget > 0 ? Math.min(configuredBudget, 5) : 5;
export class AIBudgetError extends Error {}

function monthStartUTC(now = new Date()) { return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10); }

export async function reserveUsage() {
  const db = getDb(); const client = await db.connect(); const id = randomUUID(); const month = monthStartUTC();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(73004)");
    const spent = await client.query<{ total: string }>("SELECT COALESCE(SUM(CASE WHEN status='reserved' THEN reserved_cost_usd ELSE actual_cost_usd END),0)::text AS total FROM ai_usage WHERE month_start=$1", [month]);
    if (Number(spent.rows[0].total) + MAX_RESERVED_COST_USD > AI_MONTHLY_BUDGET_USD) throw new AIBudgetError("Đã chạm giới hạn ngân sách AI tháng này.");
    await client.query("INSERT INTO ai_usage(id,month_start,status,reserved_cost_usd) VALUES($1,$2,'reserved',$3)", [id,month,MAX_RESERVED_COST_USD]);
    await client.query("COMMIT"); return id;
  } catch (error) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}

export async function settleUsage(id: string, inputTokens: number, outputTokens: number) {
  const cost = inputTokens * 0.30 / 1_000_000 + outputTokens * 1.20 / 1_000_000;
  await getDb().query("UPDATE ai_usage SET status='settled',actual_cost_usd=$1,input_tokens=$2,output_tokens=$3,settled_at=now() WHERE id=$4 AND status='reserved'", [cost,inputTokens,outputTokens,id]);
  return cost;
}

export async function failUsage(id: string) {
  // Keep the conservative reservation if request failure may still have incurred provider cost.
  await getDb().query("UPDATE ai_usage SET status='settled',actual_cost_usd=reserved_cost_usd,settled_at=now() WHERE id=$1 AND status='reserved'", [id]);
}
