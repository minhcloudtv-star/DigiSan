import { displayLabel } from "@/lib/legacy-label";
import Link from "next/link";
import {RouteMap} from "@/app/components/route-map";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionCookie } from "@/lib/participation/access";
import { loadLearning, LearningError } from "@/lib/learning/repository";
import { findJourney, photos, journeys } from "@/lib/journeys/catalog";
import { CheckIn } from "./check-in";
import { groupAction } from "./actions";
export default async function GroupPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; map?: string }>;
}) {
  const session = (await cookies()).get(sessionCookie)?.value ?? "";
  const { group, work, messages } = await loadLearning(session).catch((e) => {
    if (e instanceof LearningError) redirect("/join");
    throw e;
  });
  const query = await searchParams;
  const error = query.error;
  const stage = work.filter((w) => w.submitted_at).length,
    task = group.script.tasks[stage];
  const current = work.find((w) => w.stage === stage);
  const journey = findJourney(group.script.extensions.journeyId);
  const photoList = group.script.extensions.stagePhotos;
  const index = Number(query.map ?? stage);
  const mapIndex =
    Number.isInteger(index) && index >= 0 && index < group.script.tasks.length
      ? index
      : Math.min(stage, group.script.tasks.length - 1);
  const stop =
    journey?.id === "J10" && Array.isArray(photoList)
      ? journeys
          .flatMap((j) => j.stops)
          .find((s) => s.photo === photoList[mapIndex])
      : journey?.stops.filter((s) => s.poi !== 0)[mapIndex];
  const quiet = journey?.id === "J04";
  const previous = work.find((w) => w.stage === stage - 1);
  const guided =
    (previous?.score != null && previous.score < 6) ||
    messages.some((m) => m.stage === stage - 1 && m.kind === "hint");
  const active = group.status === "in_progress" && task;
  return (
    <main className="heritage">
      <Link href="/journeys">Thư viện hành trình</Link>
      <header>
        <small>{displayLabel(group.tripName)}</small>
        <h1>{displayLabel(group.name)}</h1>
        <p>
          {group.script.title} · {stage}/{group.script.tasks.length} chặng đã
          hoàn thành
        </p>
      </header>
      {error && <p role="alert">{error}</p>}
      {group.status === "planned" && (
        <p>
          Đã tham gia. Chờ giáo viên bắt đầu chuyến đi.{" "}
          <Link href="/group">Cập nhật</Link>
        </p>
      )}
      {group.status !== "planned" && (
        <details>
          <summary>Cốt truyện đã duyệt</summary>
          <p>{group.script.story}</p>
        </details>
      )}

      <RouteMap names={group.script.tasks.map(t=>t.title)} selected={mapIndex} photo={stop?.photo} href={k=>"?map="+k}/>
      {stop && (<>
          <a className="credit" href={photos[stop.photo].source}>
            {stop.context ? "Ảnh bối cảnh · " : ""}
            {photos[stop.photo].title} · {photos[stop.photo].author} ·{" "}
            {photos[stop.photo].license}
          </a>
        </>
      )}
      {active && (
        <>
          <h2>
            Chặng {stage + 1} · {task.title}
          </h2>
          {!current ? (
            <CheckIn stage={stage} />
          ) : (
            <>
              <article>
                <h2>Nhiệm vụ tại điểm</h2>
                <p>{task.content}</p>
                <p>{task.question}</p>
                {guided && !quiet && task.hints[0] && (
                  <aside>
                    <strong>Hỗ trợ theo tiến độ nhóm</strong>
                    <p>{task.hints[0]}</p>
                  </aside>
                )}
              </article>
              <form action={groupAction}>
                <input type="hidden" name="stage" value={stage} />
                <label>
                  {quiet ? "Nhật ký tri ân" : "Câu trả lời của nhóm"}
                  <textarea name="answer" maxLength={4000} required={!quiet} />
                </label>
                <button name="operation" value="answer">
                  Lưu và tiếp tục
                </button>
              </form>
              {!quiet && (
                <>
                  <form action={groupAction}>
                    <input type="hidden" name="stage" value={stage} />
                    <button
                      name="operation"
                      value="hint"
                      disabled={
                        messages.filter(
                          (m) => m.stage === stage && m.kind === "hint",
                        ).length >= task.hints.length
                      }
                    >
                      Xin gợi ý tiếp theo
                    </button>
                  </form>
                  <form action={groupAction}>
                    <input type="hidden" name="stage" value={stage} />
                    <label>
                      Hỏi theo tài liệu đã duyệt
                      <input required maxLength={500} name="question" />
                    </label>
                    <button name="operation" value="ask">
                      Hỏi AI Tutor
                    </button>
                  </form>
                </>
              )}
            </>
          )}
        </>
      )}
      {(!task || group.status === "completed") && (
        <h2>{quiet ? "Nhật ký tri ân" : "Kết quả chuyến đi"}</h2>
      )}
      {(!task || group.status === "completed") && (
        <article>
          <h3>
            {stage === group.script.tasks.length
              ? "Ghi nhận hoàn thành hành trình"
              : "Kết quả đã lưu"}
          </h3>
          <p>
            {displayLabel(group.name)} · {displayLabel(group.tripName)}
          </p>
          <p>
            {stage}/{group.script.tasks.length} chặng hoàn tất.
          </p>
          {!quiet && (
            <p>
              Điểm đã chấm: {work.reduce((n, w) => n + (w.score ?? 0), 0)} ·{" "}
              {work.filter((w) => w.score !== null).length} bài được đánh giá.
            </p>
          )}
          {work.length > 0 && (
            <p>
              Thời gian từ check-in đầu đến lần nộp gần nhất:{" "}
              {Math.max(
                0,
                Math.round(
                  ((
                    work.filter((w) => w.submitted_at).at(-1)?.submitted_at ??
                    work[0].checked_at
                  ).getTime() -
                    work[0].checked_at.getTime()) /
                    60000,
                ),
              )}{" "}
              phút.
            </p>
          )}
        </article>
      )}
      {group.status==="completed"&&!task&&<Link className="primary" href="/group/certificate">Xem bản ghi nhận trải nghiệm</Link>}
      {work
        .filter((w) => w.submitted_at)
        .map((w) => (
          <article key={w.stage}>
            <h3>{group.script.tasks[w.stage].title}</h3>
            <p>{w.answer}</p>
            {!quiet && (
              <small>
                {w.score === null ? "Chờ giáo viên chấm" : w.score + "/10 điểm"}
              </small>
            )}
          </article>
        ))}
      {messages.length > 0 && (
        <section>
          <h2>Ba lô tư liệu</h2>
          {messages.map((m, i) => {
            const source = group.sources.find((s) => s.id === m.source_id);
            return (
              <article key={i}>
                <small>
                  Chặng {m.stage + 1} ·{" "}
                  {m.kind === "hint" ? "Gợi ý" : "Hỏi đáp"}
                </small>
                {m.question && <h3>{m.question}</h3>}
                <p>{m.response}</p>
                {source && (
                  <p>
                    Nguồn:{" "}
                    {source.url ? (
                      <a href={source.url}>{source.title}</a>
                    ) : (
                      source.title
                    )}
                  </p>
                )}
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
