import { forEachOccurrence } from "./occurrences";
import { parseLocalDateTime, parseLocalDate } from "./dates";
import { buildPieSegmentStyle } from "./colors";
import { isPlanTerminalStatus } from "./plans";
export function expandEventOccurrencesForStats(events, rangeStart, rangeEnd) {
  const occurrences = [];
  events.forEach(event => {
    const startAt = parseLocalDateTime(event.start_at);
    const endAt = parseLocalDateTime(event.end_at);
    const durationMs = Math.max(0, endAt.getTime() - startAt.getTime());
    const pushOccurrence = occurrenceStart => {
      const occurrenceEnd = new Date(occurrenceStart.getTime() + durationMs);
      if (occurrenceEnd <= rangeStart || occurrenceStart >= rangeEnd) return;
      occurrences.push({
        ...event,
        clippedStart: new Date(Math.max(occurrenceStart.getTime(), rangeStart.getTime())),
        clippedEnd: new Date(Math.min(occurrenceEnd.getTime(), rangeEnd.getTime())),
        durationMs
      });
    };
    forEachOccurrence(event, rangeStart, rangeEnd, pushOccurrence);
  });
  return occurrences.filter(event => event.clippedEnd > event.clippedStart);
}
export function buildStatsForRange(events, plans, rangeDays, now) {
  const periodEnd = new Date(now);
  const periodStart = new Date(periodEnd.getTime() - rangeDays * 24 * 60 * 60 * 1000);
  const visibleEvents = expandEventOccurrencesForStats(events, periodStart, periodEnd);
  const categoryTotals = new Map();
  const categoryColorTotals = new Map();
  const timePoints = [periodStart.getTime(), periodEnd.getTime(), ...visibleEvents.flatMap(event => [event.clippedStart.getTime(), event.clippedEnd.getTime()])].sort((a, b) => a - b);
  for (let index = 0; index < timePoints.length - 1; index += 1) {
    const sliceStart = timePoints[index];
    const sliceEnd = timePoints[index + 1];
    if (sliceEnd <= sliceStart) continue;
    const activeEvents = visibleEvents.filter(event => event.clippedStart.getTime() <= sliceStart && event.clippedEnd.getTime() >= sliceEnd);
    if (!activeEvents.length) continue;
    const dominantEvents = activeEvents.filter(event => !activeEvents.some(otherEvent => otherEvent !== event && event.clippedStart.getTime() <= otherEvent.clippedStart.getTime() && event.clippedEnd.getTime() >= otherEvent.clippedEnd.getTime() && (event.clippedStart.getTime() < otherEvent.clippedStart.getTime() || event.clippedEnd.getTime() > otherEvent.clippedEnd.getTime())));
    const effectiveEvents = dominantEvents.length ? dominantEvents : activeEvents;
    const sliceDurationHours = (sliceEnd - sliceStart) / 3600000;
    const sharedDurationHours = sliceDurationHours / effectiveEvents.length;
    effectiveEvents.forEach(event => {
      const categoryLabel = event.displayMajor ?? event.major_category;
      categoryTotals.set(categoryLabel, (categoryTotals.get(categoryLabel) ?? 0) + sharedDurationHours);
      const colorKey = event.color || "rgb(186, 222, 255)";
      const colorTotals = categoryColorTotals.get(categoryLabel) ?? new Map();
      const currentColorStats = colorTotals.get(colorKey) ?? {
        hours: 0,
        lastSeenAt: 0
      };
      colorTotals.set(colorKey, {
        hours: currentColorStats.hours + sharedDurationHours,
        lastSeenAt: Math.max(currentColorStats.lastSeenAt, sliceEnd)
      });
      categoryColorTotals.set(categoryLabel, colorTotals);
    });
  }
  const totalHours = Math.max(1 / 60, (periodEnd.getTime() - periodStart.getTime()) / 3600000);
  const pieSegments = [...categoryTotals.entries()].sort((left, right) => right[1] - left[1]).map(([label, hours]) => {
    const dominantColor = [...(categoryColorTotals.get(label)?.entries() ?? [])].sort((left, right) => {
      if (right[1].hours !== left[1].hours) return right[1].hours - left[1].hours;
      return right[1].lastSeenAt - left[1].lastSeenAt;
    })[0]?.[0] ?? "rgb(186, 222, 255)";
    return {
      label,
      value: hours / totalHours * 100,
      ...buildPieSegmentStyle(dominantColor)
    };
  }).map(segment => ({
    ...segment,
    value: Math.max(1, Math.round(segment.value))
  }));
  const roundedTotal = pieSegments.reduce((sum, segment) => sum + segment.value, 0);
  if (roundedTotal > 100 && pieSegments.length) {
    let overflow = roundedTotal - 100;
    for (let index = pieSegments.length - 1; index >= 0 && overflow > 0; index -= 1) {
      const reducible = Math.max(0, pieSegments[index].value - 1);
      const delta = Math.min(reducible, overflow);
      pieSegments[index].value -= delta;
      overflow -= delta;
    }
  }
  const remaining = Math.max(0, 100 - pieSegments.reduce((sum, segment) => sum + segment.value, 0));
  pieSegments.push({
    label: "空白",
    value: remaining,
    color: "rgba(255,255,255,0.24)",
    topStart: "#8c939d",
    topEnd: "#5f6670",
    sideStart: "#666c76",
    sideEnd: "#353b45"
  });
  const started = plans.filter(plan => {
    const startTime = parseLocalDate(plan.start_date).getTime();
    return startTime >= periodStart.getTime() && startTime <= periodEnd.getTime();
  }).length;
  const completed = plans.filter(plan => {
    if (!plan.completedAt) return false;
    const completedTime = parseLocalDate(plan.completedAt).getTime();
    return completedTime >= periodStart.getTime() && completedTime <= periodEnd.getTime();
  }).length;
  const remainingPlans = plans.filter(plan => {
    const startTime = parseLocalDate(plan.start_date).getTime();
    return startTime <= periodEnd.getTime() && !isPlanTerminalStatus(plan.currentStatus);
  }).length;
  return {
    pieSegments,
    planStats: {
      started,
      completed,
      remaining: remainingPlans
    }
  };
}
