import routes from "./routes.json";
import credits from "./photos.json";
export const journeys = routes;
export type Journey = (typeof routes)[number];
export const findJourney = (id: unknown) => journeys.find((j) => j.id === id);
export const photos: Record<string, (typeof credits)["7"]> = credits;

export function customizeJourney(
  journey: Journey,
  theme: string,
  minutes: number,
  shortWalk: boolean,
): Journey {
  if (journey.id !== "J10") return journey;
  const base = findJourney(
    theme === "architecture" ? "J07" : theme === "history" ? "J01" : "J03",
  )!;
  const count = Math.min(
    base.stops.length,
    shortWalk ? 3 : 5,
    minutes <= 30 ? 2 : minutes <= 60 ? 3 : 5,
  );
  return {
    ...journey,
    meta: `${minutes} phút dự kiến · ${count} chặng`,
    desc:
      "Tuyến gợi ý từ chủ đề “" +
      base.title +
      "”. Giáo viên cần xác nhận điều kiện di chuyển và địa điểm trước chuyến đi.",
    stops: base.stops.slice(0, count),
  };
}
