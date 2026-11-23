import { forEachOccurrence } from "./occurrences";
import { timelineDayWidth, timelineRowHeight, timelineFutureDays } from "./constants";
import { parseLocalDateTime, parseLocalDate, diffInDays, startOfLocalDay, endOfLocalDay, getMinuteInDay } from "./dates";
export function mapEventTone(nature) {
  if (nature === "core") return "focus";
  if (nature === "support") return "normal";
  return "mix";
}
export function getTaskDurationMinutes(task) {
  return Math.max(1, task.endMinuteInDay - task.startMinuteInDay);
}
export function getTaskFontSize(label, heightPx) {
  return Math.max(6, Math.min(11, heightPx * 0.42, (timelineDayWidth - 14) / Math.max(label.length, 2) * 1.85));
}
export function isTaskContainedBy(task, otherTask) {
  if (task.id === otherTask.id) return false;
  return otherTask.startMinuteInDay <= task.startMinuteInDay && otherTask.endMinuteInDay >= task.endMinuteInDay && getTaskDurationMinutes(otherTask) > getTaskDurationMinutes(task);
}
export function findTaskContainer(task, taskGroup) {
  const candidates = taskGroup.filter(otherTask => isTaskContainedBy(task, otherTask));
  if (!candidates.length) return null;
  return candidates.sort((left, right) => getTaskDurationMinutes(left) - getTaskDurationMinutes(right))[0];
}
export function buildTimelineOverlapMarkers(taskGroup) {
  const points = [0, 24 * 60];
  taskGroup.forEach(task => {
    const overlapStart = Math.max(task.startMinuteInDay, 0);
    const overlapEnd = Math.min(task.endMinuteInDay, 24 * 60);
    if (overlapEnd > overlapStart) {
      points.push(overlapStart, overlapEnd);
    }
  });
  const sortedPoints = [...new Set(points)].sort((a, b) => a - b);
  return sortedPoints.map((point, index) => {
    const nextPoint = sortedPoints[index + 1];
    if (nextPoint == null || nextPoint <= point) return null;
    const activeTasks = taskGroup.filter(task => task.startMinuteInDay < nextPoint && task.endMinuteInDay > point);
    if (activeTasks.length < 2) return null;
    const hasContainment = activeTasks.some(task => activeTasks.some(otherTask => isTaskContainedBy(task, otherTask)));
    if (hasContainment) return null;
    return {
      key: `${point}-${nextPoint}`,
      topPx: point / 60 * timelineRowHeight,
      heightPx: Math.max(4, (nextPoint - point) / 60 * timelineRowHeight),
      tasks: activeTasks,
      background: `repeating-linear-gradient(135deg, ${activeTasks.map((item, markerIndex) => `${item.color} ${markerIndex * 10}px ${(markerIndex + 1) * 10}px`).join(", ")})`
    };
  }).filter(Boolean);
}
export function buildTimelineEventCards(taskGroup) {
  const sortedTasks = [...taskGroup].sort((left, right) => {
    const startDiff = left.startMinuteInDay - right.startMinuteInDay;
    if (startDiff !== 0) return startDiff;
    return getTaskDurationMinutes(right) - getTaskDurationMinutes(left);
  });
  return sortedTasks.map(task => {
    const container = findTaskContainer(task, sortedTasks);
    const isFutureSegment = task.dayOffset > 0;
    let eventOpacity = 0.52;
    if (task.nature === "core") eventOpacity = 1;
    if (task.nature === "non_core") eventOpacity = 0.74;
    if (task.nature === "support") eventOpacity = 0.46;
    if (isFutureSegment) eventOpacity *= 0.66;
    const heightPx = Math.max(6, (task.endMinuteInDay - task.startMinuteInDay) / 60 * timelineRowHeight);
    const fontSize = getTaskFontSize(task.label, heightPx);
    return {
      ...task,
      containerId: container?.id ?? null,
      isNested: Boolean(container),
      topPx: task.startMinuteInDay / 60 * timelineRowHeight,
      heightPx,
      fontSize,
      eventOpacity,
      zIndex: container ? 7 : 4
    };
  });
}
export function expandTimelineEvents(events, rangeStart, rangeEnd, timelinePastOffset) {
  const occurrences = [];
  const todayIndex = timelinePastOffset;
  events.forEach(event => {
    const baseStart = parseLocalDateTime(event.start_at);
    const baseEnd = parseLocalDateTime(event.end_at);
    const durationMs = Math.max(0, baseEnd.getTime() - baseStart.getTime());
    const repeatUntil = event.repeat_until ? parseLocalDate(event.repeat_until) : null;
    const startDayIndex = diffInDays(baseStart, rangeStart);
    const endDayIndex = repeatUntil ? diffInDays(repeatUntil, rangeStart) : null;
    const dailyLabelDayIndex = event.repeat_type === "daily" ? startDayIndex > todayIndex ? startDayIndex : endDayIndex !== null && endDayIndex < todayIndex ? endDayIndex : todayIndex : null;
    const pushOccurrence = occurrenceStart => {
      const occurrenceEnd = new Date(occurrenceStart.getTime() + durationMs);
      if (occurrenceEnd < rangeStart || occurrenceStart > rangeEnd) return;
      let sliceStart = new Date(occurrenceStart);
      while (sliceStart < occurrenceEnd) {
        const sliceDayStart = startOfLocalDay(sliceStart);
        const sliceDayEnd = endOfLocalDay(sliceStart);
        const sliceEnd = new Date(Math.min(occurrenceEnd.getTime(), sliceDayEnd.getTime()));
        const diffDays = Math.round((sliceDayStart.getTime() - rangeStart.getTime()) / 86400000);
        const startMinuteInDay = getMinuteInDay(sliceStart);
        const endMinuteInDay = Math.max(startMinuteInDay + 1, getMinuteInDay(sliceEnd, sliceEnd.getTime() === sliceDayEnd.getTime()));
        occurrences.push({
          id: `${event.id}-${occurrenceStart.toISOString()}-${diffDays}`,
          sourceId: event.id,
          dayIndex: diffDays,
          start: sliceStart.getHours(),
          end: Math.max(sliceStart.getHours() + 1, sliceEnd.getHours()),
          startMinuteInDay,
          endMinuteInDay,
          tone: mapEventTone(event.nature),
          label: event.displayTaskName,
          note: event.displayNote,
          category: `${event.displayMajor} · ${event.displayMinor}`,
          majorCategory: event.displayMajor,
          minorCategory: event.displayMinor,
          color: event.color,
          isRepeating: event.repeat_type !== "none",
          repeatType: event.repeat_type,
          repeatUntil: event.repeat_until,
          showDailyLabel: event.repeat_type === "daily" && diffDays === dailyLabelDayIndex,
          nature: event.nature,
          originalStart: event.start_at,
          originalEnd: event.end_at
        });
        sliceStart = sliceEnd;
      }
    };
    forEachOccurrence(event, rangeStart, rangeEnd, pushOccurrence);
  });
  return occurrences.filter(item => item.dayIndex >= 0 && item.dayIndex <= timelinePastOffset + timelineFutureDays);
}
