export const tripStatuses = ["draft", "planned", "in_progress", "completed", "cancelled"] as const;
export type TripStatus = (typeof tripStatuses)[number];

const tripNameMaxLength = 160;
const groupNameMaxLength = 120;

export function canTransitionTripStatus(from: TripStatus, to: TripStatus) {
  return (from === "draft" && ["planned", "cancelled"].includes(to)) ||
    (from === "planned" && ["in_progress", "cancelled"].includes(to)) ||
    (from === "in_progress" && ["completed", "cancelled"].includes(to));
}

export function validateTripFields(input: {
  name: string;
  maxGroupSize: number;
  scheduledAt: string;
}) {
  const name = input.name.trim();
  if (!name || name.length > tripNameMaxLength) throw new Error("Tên chuyến đi phải từ 1 đến 160 ký tự.");
  if (!Number.isSafeInteger(input.maxGroupSize) || input.maxGroupSize < 1) throw new Error("Sức chứa mỗi nhóm phải là số nguyên dương.");

  let scheduledAt: Date | null = null;
  if (input.scheduledAt) {
    scheduledAt = new Date(input.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime())) throw new Error("Thời gian chuyến đi không hợp lệ.");
  }

  return { name, maxGroupSize: input.maxGroupSize, scheduledAt };
}

export function validateTripGroupName(input: string) {
  const name = input.trim();
  if (!name || name.length > groupNameMaxLength) throw new Error("Tên nhóm phải từ 1 đến 120 ký tự.");
  return name;
}

export function isTripId(id: string) {
  return /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id);
}
