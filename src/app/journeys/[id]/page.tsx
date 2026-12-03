import {RouteMap} from "@/app/components/route-map";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { customizeJourney, findJourney, photos } from "@/lib/journeys/catalog";
export default async function JourneyPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    stage?: string;
    theme?: string;
    minutes?: string;
    walk?: string;
  }>;
}) {
  const template = findJourney((await params).id);
  if (!template) notFound();
  const query = await searchParams;
  const minutes = [30, 60, 90].includes(Number(query.minutes))
    ? Number(query.minutes)
    : 60;
  const j = query.theme
    ? customizeJourney(template, query.theme, minutes, query.walk === "short")
    : template;
  const stageUrl = (i: number) => {
    const q = new URLSearchParams({ stage: String(i + 1) });
    if (j.id === "J10" && query.theme) {
      q.set("theme", query.theme);
      q.set("minutes", String(minutes));
      if (query.walk === "short") q.set("walk", "short");
    }
    return "?" + q.toString();
  };
  const index = Number((await searchParams).stage ?? 1) - 1,
    stop = j.stops[index];
  if (!Number.isInteger(index) || !stop) notFound();
  const photo = photos[stop.photo];
  return (
    <main className="heritage">
      <Link href="/journeys">‹ Thư viện</Link>
      <header>
        <small>HỒ SƠ HÀNH TRÌNH / {j.id}</small>
        <h1>{j.title}</h1>
        <p>{j.desc}</p>
      </header>
      {j.id === "J10" && (
        <form method="get">
          <h2>Thiết kế tuyến của nhóm</h2>
          <label>
            Chủ đề
            <select name="theme" defaultValue={query.theme || "people"}>
              <option value="people">Con người và hiện vật</option>
              <option value="architecture">Kiến trúc</option>
              <option value="history">Lịch sử năm 1972</option>
            </select>
          </label>
          <label>
            Thời gian
            <select name="minutes" defaultValue={minutes}>
              {[30, 60, 90].map((t) => (
                <option value={t} key={t}>
                  {t} phút
                </option>
              ))}
            </select>
          </label>
          <label>
            Di chuyển
            <select name="walk" defaultValue={query.walk || "standard"}>
              <option value="standard">Theo chủ đề</option>
              <option value="short">Ưu tiên ít điểm</option>
            </select>
          </label>
          <button>Xem phương án</button>
        </form>
      )}
      {j.id === "J11" && (
        <p>
          Lịch sự kiện ngày 27/7 cần được ban tổ chức xác nhận trước khi đoàn
          tham gia.
        </p>
      )}
      <p>{j.meta} · Tuyến đề xuất</p>
      <RouteMap names={j.stops.map(s=>s.name)} selected={index} photo={stop.photo} href={stageUrl}/>
      <article>
        <Image
          src={"/heritage/" + stop.photo + ".jpg"}
          width={680}
          height={380}
          className="stage-photo"
          alt={photo.title}
        />
        <a className="credit" href={photo.source}>
          {stop.context ? "Ảnh bối cảnh · " : ""}
          {photo.title} · {photo.author} · {photo.license} · cắt khung ↗
        </a>
        <h2>{stop.name}</h2>
        <p>{stop.question}</p>
      </article>
      <nav className="route-list">
        {j.stops.map((s, k) => (
          <Link key={k} href={stageUrl(k)}>
            {k + 1}. {s.name}
          </Link>
        ))}
      </nav>
      <Link className="primary" href="/join">
        Tham gia chuyến của lớp
      </Link>
    </main>
  );
}
