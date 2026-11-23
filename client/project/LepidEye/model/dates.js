export function getBeijingNow() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    weekday: "short"
  }).formatToParts(new Date());
  const get = type => parts.find(part => part.type === type)?.value ?? "";
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    minute: Number(get("minute"))
  };
}
export function addDays(baseDate, offset) {
  const next = new Date(baseDate);
  next.setDate(next.getDate() + offset);
  return next;
}
export function formatDateLabel(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${month}/${day}`;
}
export function parseLocalDateTime(value) {
  return new Date(value.replace(" ", "T"));
}
export function parseLocalDate(value) {
  return new Date(`${value}T00:00:00`);
}
export function startOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}
export function endOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 24, 0, 0, 0);
}
export function getMinuteInDay(date, treatMidnightAsDayEnd = false) {
  const minute = date.getHours() * 60 + date.getMinutes();
  if (treatMidnightAsDayEnd && minute === 0) return 24 * 60;
  return minute;
}
export function diffInDays(fromDate, toDate) {
  return Math.round((startOfLocalDay(fromDate).getTime() - startOfLocalDay(toDate).getTime()) / 86400000);
}
export function addMonths(date, offset) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + offset);
  return next;
}
export function startOfWeek(date) {
  const next = startOfLocalDay(date);
  const day = next.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  next.setDate(next.getDate() + offset);
  return next;
}
export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
}
export function startOfYear(date) {
  return new Date(date.getFullYear(), 0, 1, 0, 0, 0, 0);
}
export function getPlanPeriodStart(date, scale) {
  if (scale === "day") return startOfLocalDay(date);
  if (scale === "week") return startOfWeek(date);
  if (scale === "month") return startOfMonth(date);
  return startOfYear(date);
}
export function addPlanPeriods(date, scale, offset) {
  if (scale === "day") return addDays(date, offset);
  if (scale === "week") return addDays(date, offset * 7);
  if (scale === "month") return addMonths(date, offset);
  return new Date(date.getFullYear() + offset, 0, 1, 0, 0, 0, 0);
}
export function getPlanPeriodLabel(startDate, scale) {
  if (scale === "day") return formatDateLabel(startDate);
  if (scale === "week") {
    const thursday = addDays(startDate, 3);
    return formatDateLabel(thursday);
  }
  if (scale === "month") return `${String(startDate.getMonth() + 1).padStart(2, "0")}月`;
  return `${startDate.getFullYear()}`;
}
export function findPlanAxisIndex(date, axis) {
  const time = startOfLocalDay(date).getTime();
  for (let index = 0; index < axis.length; index += 1) {
    const period = axis[index];
    if (time >= period.startDate.getTime() && time < period.endDate.getTime()) {
      return index;
    }
  }
  return -1;
}
export function getPlanAxisPosition(date, axis, unitWidth) {
  const centeredDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
  const time = centeredDate.getTime();
  if (!axis.length) return 0;
  const firstStart = axis[0].startDate.getTime();
  const lastEnd = axis.at(-1).endDate.getTime();
  if (time <= firstStart) return 0;
  if (time >= lastEnd) return axis.length * unitWidth;
  for (let index = 0; index < axis.length; index += 1) {
    const period = axis[index];
    const periodStart = period.startDate.getTime();
    const periodEnd = period.endDate.getTime();
    if (time >= periodStart && time < periodEnd) {
      const fraction = (time - periodStart) / Math.max(1, periodEnd - periodStart);
      return index * unitWidth + fraction * unitWidth;
    }
  }
  return axis.length * unitWidth;
}
export function formatDateTimeField(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hour}:${minute}`;
}
export function formatDateField(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
export function getDurationMinutes(startAt, endAt) {
  if (!startAt || !endAt) return 60;
  const durationMs = new Date(endAt).getTime() - new Date(startAt).getTime();
  return Math.max(1, Math.round(durationMs / 60000));
}
export function buildEndAtFromDuration(startAt, durationMinutes) {
  const startTime = new Date(startAt).getTime();
  const duration = Number(durationMinutes);
  if (!startAt || Number.isNaN(startTime) || Number.isNaN(duration) || duration <= 0) return "";
  return formatDateTimeField(new Date(startTime + duration * 60000));
}
export function formatDateTimeDisplay(value) {
  if (!value) return "未设置";
  return value.replace("T", " ").replace(/:\d{2}$/u, "");
}
