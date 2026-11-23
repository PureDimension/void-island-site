import { parseLocalDateTime, addDays, addMonths } from "./dates";

// One recurrence rule for both timeline placement and duration statistics.
export function forEachOccurrence(event, rangeStart, rangeEnd, visit) {
  const start = parseLocalDateTime(event.start_at);
  const duration = Math.max(0, parseLocalDateTime(event.end_at) - start);
  const repeatEnd = event.repeat_until ? new Date(`${event.repeat_until}T23:59:59`) : rangeEnd;
  let cursor = start;
  while (cursor <= rangeEnd && (event.repeat_type === "none" || cursor <= repeatEnd)) {
    if (cursor.getTime() + duration > rangeStart.getTime()) visit(cursor);
    if (event.repeat_type === "daily") cursor = addDays(cursor, 1);else if (event.repeat_type === "weekly") cursor = addDays(cursor, 7);else if (event.repeat_type === "monthly") cursor = addMonths(cursor, 1);else break;
  }
}
