import type { components } from "@/client/api/generated/schema";
import type { useHoverCard } from "../hooks/useHoverCard";
import type { buildTimelineEventCards, buildTimelineOverlapMarkers } from "../model/timeline";
import { memo } from "react";
import { timelineDayWidth } from "../model/constants";

type Task = components["schemas"]["TimelineTask"];
const category = (task: Task) => `${task.majorCategory} · ${task.minorCategory}`;
const times = (task: Task) => [`起始时间：${task.originalStart}`, ...(task.originalEnd ? [`结束时间：${task.originalEnd}`] : [])];

export default memo(function TimelineDayColumn({ dayIndex, cards, overlapMarkers, show, leave }: { dayIndex: number; cards: ReturnType<typeof buildTimelineEventCards>; overlapMarkers: ReturnType<typeof buildTimelineOverlapMarkers> } & Pick<ReturnType<typeof useHoverCard>, "show" | "leave">) {
  return <div className="timeline-day-overlay" style={{ left: dayIndex * timelineDayWidth }}>
    {cards.map(task => <div key={task.id} className={`timeline-task ${task.tone} ${task.isNested ? "nested" : ""}`}
      style={{ top: task.topPx, height: task.heightPx, zIndex: task.zIndex, "--event-color": task.color ?? "rgb(186, 222, 255)", "--event-opacity": task.eventOpacity }}
      onMouseLeave={leave} onMouseEnter={e => show(e, { type: "event", id: task.sourceId, title: task.label,
        lines: [`事务分类：${category(task)}`, ...times(task), task.note || "无备注"] })}>
      <span className="timeline-task-text" style={{ fontSize: task.fontSize }}>{task.label}</span>
    </div>)}
    {overlapMarkers.map(({ key, topPx, heightPx, background, tasks }) =>
      <div key={key} className="timeline-overlap-marker strong" style={{ top: topPx, height: heightPx, background }}
        onMouseLeave={leave} onMouseEnter={e => show(e, { title: "事务重叠", lines: [
          `事务分类：${tasks.map(category).join(" / ")}`, ...tasks.flatMap(times), tasks.map(t => t.note).filter(Boolean).join(" / ") || "无备注",
        ] })} />)}
  </div>;
});
