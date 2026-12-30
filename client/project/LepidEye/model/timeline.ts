import type { components } from "../../../api/generated/schema";
type TimelineTask = components["schemas"]["TimelineTask"];
import { timelineDayWidth, timelineRowHeight } from "./constants";
import { timeSlices, containsInterval } from "../../../../lib/intervals";

const tone: Partial<Record<string, string>> = { core: "focus", support: "normal" };
const opacity: Partial<Record<string, number>> = { core: 1, non_core: 0.74, support: 0.46 };
const duration = (task: TimelineTask) => task.endMinuteInDay - task.startMinuteInDay;
const nestedIn = (task: TimelineTask, parent: TimelineTask) => containsInterval(parent.startMinuteInDay, parent.endMinuteInDay, task.startMinuteInDay, task.endMinuteInDay);

export function buildTimelineOverlapMarkers(tasks: TimelineTask[]) {
  const markers: { key: string; topPx: number; heightPx: number; tasks: TimelineTask[]; background: string }[] = [];
  for (const { start, end, active } of timeSlices(tasks, t => t.startMinuteInDay, t => t.endMinuteInDay)) {
    if (active.length < 2 || active.some(t => active.some(p => nestedIn(t, p)))) continue;
    const stripes = active.map((t, i) => `${t.color} ${i * 10}px ${(i + 1) * 10}px`);
    markers.push({ key: `${start}-${end}`, topPx: start / 60 * timelineRowHeight,
      heightPx: Math.max(4, (end - start) / 60 * timelineRowHeight), tasks: active,
      background: `repeating-linear-gradient(135deg, ${stripes.join(", ")})` });
  }
  return markers;
}
export function buildTimelineEventCards(taskGroup: TimelineTask[]) {
  const sortedTasks = [...taskGroup].sort((left, right) => {
    const startDiff = left.startMinuteInDay - right.startMinuteInDay;
    if (startDiff !== 0) return startDiff;
    return duration(right) - duration(left);
  });
  return sortedTasks.map(task => {
    const isNested = sortedTasks.some(other => nestedIn(task, other));
    const eventOpacity = opacity[task.nature] ?? 0.52;
    const heightPx = Math.max(6, (task.endMinuteInDay - task.startMinuteInDay) / 60 * timelineRowHeight);
    const fontSize = Math.max(6, Math.min(11, heightPx * 0.42, (timelineDayWidth - 14) / Math.max(task.label.length, 2) * 1.85));
    return {
      ...task, tone: tone[task.nature] ?? "mix",
      isNested,
      topPx: task.startMinuteInDay / 60 * timelineRowHeight,
      heightPx,
      fontSize,
      eventOpacity,
      zIndex: isNested ? 7 : 4
    };
  });
}
