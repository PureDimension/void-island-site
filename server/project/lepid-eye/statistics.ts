import type { sanitizeEventForMode } from "./visibility";
import { forEachOccurrence } from "./occurrences";
import { timeSlices, containsInterval } from "../../../lib/intervals";

type Event = ReturnType<typeof sanitizeEventForMode> & { major_category?: string };

function categoryHours(events: Event[], from: number, to: number) {
  const occurrences: { event: Event; start: number; end: number }[] = [];
  for (const event of events) {
    forEachOccurrence(event, from, to, (start, end) => occurrences.push({
      event, start: Math.max(from, start), end: Math.min(to, end),
    }));
  }
  const categories = new Map<string, { label: string; hours: number; colors: Map<string, { color: string; hours: number; last: number }> }>();
  for (const { start, end, active } of timeSlices(occurrences, o => o.start, o => o.end)) {
    // A nested event owns its interval. Peers share that interval equally.
    const owners = active.filter(o => !active.some(n => containsInterval(o.start, o.end, n.start, n.end)));
    const share = (end - start) / 3600000 / owners.length;
    for (const { event } of owners) {
      const label = event.displayMajor ?? event.major_category!;
      const color = event.color || "rgb(186, 222, 255)";
      if (!categories.has(label)) categories.set(label, { label, hours: 0, colors: new Map() });
      const group = categories.get(label)!;
      group.hours += share;
      group.colors.set(color, { color, hours: (group.colors.get(color)?.hours ?? 0) + share, last: end });
    }
  }
  return [...categories.values()].sort((a, b) => b.hours - a.hours);
}

function pieForRange(events: Event[], rangeDays: number, now: number) {
  const hours = rangeDays * 24;
  const from = now - hours * 3600000;
  const pieSegments: { label: string; value: number; color: string | null }[] = categoryHours(events, from, now).map(({ label, hours: used, colors }) => {
    const [dominant] = [...colors.values()].sort((a, b) => b.hours - a.hours || b.last - a.last);
    return { label, value: Math.max(1, Math.round(used / hours * 100)), color: dominant.color };
  });
  const minimum = pieSegments.length > 100 ? 0 : 1;
  let blank = 100 - pieSegments.reduce((sum, s) => sum + s.value, 0);
  for (let i = pieSegments.length - 1; i >= 0 && blank < 0; i--) {
    const excess = Math.min(-blank, pieSegments[i].value - minimum);
    pieSegments[i].value -= excess;
    blank += excess;
  }
  pieSegments.push({ label: "空白", value: Math.max(0, blank), color: null });
  return pieSegments;
}

export { pieForRange };
