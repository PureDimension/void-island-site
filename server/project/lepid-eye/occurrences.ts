import type { sanitizeEventForMode } from "./visibility";
import type { EventRow, TimelineDay } from "./types";
// SQLite stores Beijing wall-clock strings. Use UTC arithmetic on those fields
// so the host timezone and daylight saving time never shift an occurrence.
const day = 86400000;
const wallTime = (value: string) => Date.parse(value.replace(" ", "T") + "Z");
const dateKey = (time: number) => new Date(time).toISOString().slice(0, 10);
const clockText = (time: number) => new Date(time).toISOString().slice(0, 19).replace("T", " ");
const beijingTime = () => Date.now() + 8 * 3600000;

function forEachOccurrence(event: Pick<EventRow, "start_at" | "end_at" | "repeat_type" | "repeat_until">, from: number, to: number, visit: (start: number, end: number) => void) {
  let start = wallTime(event.start_at);
  const duration = wallTime(event.end_at) - start;
  if (!(duration > 0)) return;
  const until = event.repeat_until ? wallTime(event.repeat_until + "T00:00:00") + day : Infinity;
  const step = { daily: day, weekly: 7 * day }[event.repeat_type];
  if (step) start += step * Math.max(0, Math.floor((from - duration - start) / step));
  while (start < to && (event.repeat_type === "none" || start < until)) {
    if (start + duration > from) visit(start, start + duration);
    if (step) start += step;
    else if (event.repeat_type === "monthly") {
      const next = new Date(start);
      start = next.setUTCMonth(next.getUTCMonth() + 1);
    } else break;
  }
}

function timelineDays(events: ReturnType<typeof sanitizeEventForMode>[], from: number, count: number) {
  const days: TimelineDay[] = Array.from({ length: count }, (_, i) => ({ date: dateKey(from + i * day), tasks: [] }));
  const to = from + count * day;
  for (const event of events) {
    forEachOccurrence(event, from, to, (start, end) => {
      for (let cursor = Math.max(from, start); cursor < Math.min(end, to);) {
        const index = Math.floor((cursor - from) / day);
        const midnight = from + index * day;
        const finish = Math.min(end, midnight + day);
        const startMinuteInDay = Math.floor((cursor - midnight) / 60000);
        days[index].tasks.push({
          id: event.id + "-" + start, sourceId: event.id, startMinuteInDay,
          endMinuteInDay: Math.max(startMinuteInDay + 1, Math.floor((finish - midnight) / 60000)),
          nature: event.nature, color: event.color, label: event.displayTaskName, note: event.displayNote,
          majorCategory: event.displayMajor, minorCategory: event.displayMinor,
          originalStart: event.start_at, originalEnd: event.end_at,
        });
        cursor = finish;
      }
    });
  }
  return days;
}

export { day, wallTime, dateKey, clockText, beijingTime, forEachOccurrence, timelineDays };
