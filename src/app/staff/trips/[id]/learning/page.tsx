import { displayLabel } from "@/lib/legacy-label";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccount } from "@/lib/auth/session";
import { learningReport } from "@/lib/learning/repository";
import { manageLearning } from "./actions";
export default async function Teaching({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const { id } = await params,
    account = await requireAccount(),
    report = await learningReport(id, account);
  if (!report) notFound();
  const { trip, groups, work, points, messages } = report,
    script = trip.script_snapshot;
  const editable = ["draft", "planned"].includes(trip.status),
    quiet = script.extensions.journeyId === "J04";
  const query = await searchParams;
  return (
    <main className="heritage">
      <Link href={"/staff/trips/" + id}>‹ Quản lý chuyến đi</Link>
      <header>
        <small>{displayLabel(trip.name)}</small>
        <h1>
          {editable
            ? "Chuẩn bị điểm GPS"
            : trip.status === "completed"
              ? "Báo cáo chuyến học"
              : "Theo dõi chuyến đi"}
        </h1>
      </header>
      {query.error && <p role="alert">{query.error}</p>}
      {query.saved && <p role="status">Đã lưu thay đổi.</p>}
      {(editable ||
        (trip.status === "in_progress" &&
          points.length < script.tasks.length)) && (
        <section>
          <p>
            Nhập tọa độ đã khảo sát theo độ thập phân. Bán kính tính bằng mét,
            đã bao gồm sai số thiết bị.
          </p>
          {script.tasks.map((t, i) => {
            const p = points.find((c) => c.stage === i);
            if (!editable && p) return null;
            return (
              <form action={manageLearning} key={i}>
                <h2>
                  {i + 1}. {t.title}
                </h2>
                <input type="hidden" name="trip" value={id} />
                <input type="hidden" name="stage" value={i} />
                <label>
                  Vĩ độ
                  <input
                    required
                    type="number"
                    step="any"
                    min="-90"
                    max="90"
                    name="latitude"
                    defaultValue={p?.latitude}
                  />
                </label>
                <label>
                  Kinh độ
                  <input
                    required
                    type="number"
                    step="any"
                    min="-180"
                    max="180"
                    name="longitude"
                    defaultValue={p?.longitude}
                  />
                </label>
                <label>
                  Bán kính (m)
                  <input
                    required
                    type="number"
                    min="1"
                    max="1000"
                    name="radius"
                    defaultValue={p?.radius}
                  />
                </label>
                <button>Lưu điểm GPS</button>
              </form>
            );
          })}
        </section>
      )}
      <h2>Tiến độ {groups.length} nhóm</h2>
      <Link href={"/staff/trips/" + id + "/learning"}>Cập nhật tiến độ</Link>
      {!trip.available && <p>Dữ liệu học tập đã hết thời hạn lưu 90 ngày.</p>}
      {groups.map((g) => {
        const entries = work.filter((w) => w.group_id === g.id),
          answered = entries.filter((w) => w.submitted_at),
          logs = messages.filter((m) => m.group_id === g.id);
        const elapsed = answered.length
          ? Math.max(
              0,
              Math.round(
                (answered[answered.length - 1].submitted_at!.getTime() -
                  entries[0].checked_at.getTime()) /
                  60000,
              ),
            )
          : null;
        return (
          <article key={g.id}>
            <h2>{displayLabel(g.name)}</h2>
            <p>
              {answered.length}/{script.tasks.length} chặng đã nộp ·{" "}
              {logs.filter((l) => l.kind === "hint").length} lượt gợi ý
            </p>
            {elapsed !== null && (
              <p>Thời gian từ check-in đầu đến lần nộp cuối: {elapsed} phút.</p>
            )}
            {!quiet && (
              <p>
                Tổng điểm đã chấm:{" "}
                {answered.reduce((n, w) => n + (w.score ?? 0), 0)} ·{" "}
                {answered.filter((w) => w.score !== null).length}/
                {answered.length} bài đã chấm
              </p>
            )}
            {entries.map((w) => (
              <details key={w.stage}>
                <summary>
                  {script.tasks[w.stage].title} ·{" "}
                  {w.answer ? "Đã nộp" : "Đã check-in"}
                </summary>
                <p>{w.answer}</p>
                {logs
                  .filter((l) => l.stage === w.stage)
                  .map((l, i) => (
                    <p key={i}>
                      {l.kind === "hint" ? "Gợi ý" : l.question} · {l.response}
                    </p>
                  ))}
                {w.answer && !quiet && (
                  <form action={manageLearning}>
                    <input type="hidden" name="trip" value={id} />
                    <input type="hidden" name="group" value={g.id} />
                    <input type="hidden" name="stage" value={w.stage} />
                    <label>
                      Điểm (0–10)
                      <input
                        name="score"
                        type="number"
                        min={0}
                        max={10}
                        required
                        defaultValue={w.score ?? ""}
                      />
                    </label>
                    <button name="operation" value="grade">
                      Lưu điểm
                    </button>
                  </form>
                )}
              </details>
            ))}
          </article>
        );
      })}
    </main>
  );
}
