const beijingClock = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
export function getBeijingNow() {
  const parts = Object.fromEntries(beijingClock.formatToParts(new Date()).map(p => [p.type, Number(p.value)]));
  return new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
}
export function addDays(date: Date, offset: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + offset);
  return next;
}
export function addMonths(date: Date, offset: number) {
  const next = new Date(date);
  next.setMonth(next.getMonth() + offset);
  return next;
}
export const parseLocalDateTime = (value: string) => new Date(value.replace(" ", "T"));
export const parseLocalDate = (value: string) => new Date(value + "T00:00:00");
export const startOfLocalDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const pad = (n: number) => String(n).padStart(2, "0");
export const formatDateField = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const formatDateTimeField = (d: Date) => `${formatDateField(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const formatDateTimeDisplay = (v: string | null | undefined) => v ? v.replace("T", " ").replace(/:\d{2}$/u, "") : "未设置";
export const getDurationMinutes = (start: string, end: string) => Math.max(1, Math.round((+parseLocalDateTime(end) - +parseLocalDateTime(start)) / 60000));
export function buildEndAtFromDuration(startAt: string, durationMinutes: string | number) {
  const start = +new Date(startAt);
  const duration = Number(durationMinutes);
  return startAt && Number.isFinite(start) && Number.isFinite(duration) && duration > 0
    ? formatDateTimeField(new Date(start + duration * 60000)) : "";
}

export function calendarAxis(today: Date, past: number, future: number, scale = "day") {
  function boundary(offset: number) {
    if (scale === "week") return addDays(today, offset * 7 - (today.getDay() + 6) % 7);
    if (scale === "month") return new Date(today.getFullYear(), today.getMonth() + offset, 1);
    if (scale === "year") return new Date(today.getFullYear() + offset, 0, 1);
    return addDays(today, offset);
  }
  return Array.from({ length: past + future + 1 }, (_, index) => {
    const offset = index - past;
    const startDate = boundary(offset);
    const labelDate = scale === "week" ? addDays(startDate, 3) : startDate;
    const month = pad(labelDate.getMonth() + 1);
    const label = scale === "year" ? String(labelDate.getFullYear()) : scale === "month" ? month + "月" : month + "/" + pad(labelDate.getDate());
    return { key: formatDateField(startDate), offset, startDate, endDate: boundary(offset + 1), label, isToday: offset === 0 };
  });
}
export const findPlanAxisIndex = (date: Date, axis: ReturnType<typeof calendarAxis>) => axis.findIndex(p => date >= p.startDate && date < p.endDate);
export function getPlanAxisPosition(date: Date, axis: ReturnType<typeof calendarAxis>, width: number) {
  const noon = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  if (!axis.length || noon < axis[0].startDate) return 0;
  const index = findPlanAxisIndex(noon, axis);
  if (index < 0) return axis.length * width;
  const { startDate, endDate } = axis[index];
  return (index + (+noon - +startDate) / (+endDate - +startDate)) * width;
}
