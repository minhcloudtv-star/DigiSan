// Older local trips and review events are immutable after a trip starts.
const labels = new Map([
  ["MVP DEMO · Thành cổ Quảng Trị · Trực tiếp", "Khám phá Thành cổ Quảng Trị"],
  ["MVP DEMO · Thành cổ Quảng Trị · Báo cáo mẫu", "Hành trình ký ức Thành cổ"],
  ["Hoa Phượng · Demo trực tiếp", "Hoa Phượng"],
  ["Mô phỏng quy trình duyệt trong dữ liệu demo MVP local.", "Ghi nhận quy trình duyệt trên dữ liệu thực hành."],
]);

export function displayLabel(value: string) {
  return labels.get(value) ?? value;
}
