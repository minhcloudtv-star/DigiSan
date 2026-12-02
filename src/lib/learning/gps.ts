export type Position = { latitude: number; longitude: number };
export type Checkpoint = Position & { radius: number };
const radians = (degrees: number) => (degrees * Math.PI) / 180;
export function validPosition(p: Position) {
  return (
    Number.isFinite(p.latitude) &&
    Math.abs(p.latitude) <= 90 &&
    Number.isFinite(p.longitude) &&
    Math.abs(p.longitude) <= 180
  );
}
export function distanceMeters(a: Position, b: Position) {
  const dLat = radians(b.latitude - a.latitude),
    dLon = radians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(a.latitude)) *
      Math.cos(radians(b.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}
export function checkPosition(
  target: Checkpoint,
  reading: Position & { accuracy: number; timestamp: number },
  now = Date.now(),
) {
  if (
    !validPosition(reading) ||
    !Number.isFinite(reading.timestamp) ||
    reading.timestamp < now - 60_000 ||
    reading.timestamp > now + 5_000
  )
    return "Vị trí đã cũ hoặc không hợp lệ. Hãy đo lại.";
  if (
    !Number.isFinite(reading.accuracy) ||
    reading.accuracy < 0 ||
    reading.accuracy > target.radius
  )
    return "Sai số GPS quá lớn. Hãy ra vị trí thoáng rồi thử lại.";
  if (distanceMeters(target, reading) + reading.accuracy > target.radius)
    return "Thiết bị chưa nằm đủ gần điểm. Di chuyển cùng đoàn rồi thử lại.";
  return null;
}
