import { memo } from "react";
import { timelineDayWidth } from "../model/constants";
const TimelineDayColumn = memo(function TimelineDayColumn({
  day,
  dayIndex,
  cards,
  overlapMarkers,
  isCreator,
  onHover,
  onHoverMove,
  onHoverEnd
}) {
  return <div className={`timeline-day-overlay ${day.isToday ? "today" : ""}`} style={{
    left: `${dayIndex * timelineDayWidth}px`
  }}>
      {cards.map(task => {
      const taskHoverDetail = {
        type: "event",
        title: task.label,
        lines: [`事务分类：${task.majorCategory} · ${task.minorCategory}`, `起始时间：${task.originalStart}`, task.originalEnd ? `结束时间：${task.originalEnd}` : null, task.note || "无备注"].filter(Boolean),
        editTarget: isCreator ? {
          entity: "event",
          id: task.sourceId
        } : null
      };
      return <div key={task.id} className={`timeline-task ${task.tone ?? "mix"} ${task.isNested ? "nested" : ""}`} style={{
        top: `${task.topPx}px`,
        height: `${task.heightPx}px`,
        zIndex: task.zIndex,
        "--event-color": task.color ?? "rgb(186, 222, 255)",
        "--event-opacity": task.eventOpacity
      }} onMouseEnter={event => onHover(event, taskHoverDetail)} onMouseMove={onHoverMove} onMouseLeave={onHoverEnd}>
            <span className="timeline-task-text" style={{
          fontSize: `${task.fontSize}px`
        }}>
              {task.label}
            </span>
          </div>;
    })}
      {overlapMarkers.map(marker => {
      const overlapHoverDetail = {
        type: "event",
        title: "事务重叠",
        lines: [`事务分类：${marker.tasks.map(item => `${item.majorCategory} · ${item.minorCategory}`).join(" / ")}`, ...marker.tasks.flatMap(item => [`起始时间：${item.originalStart}`, item.originalEnd ? `结束时间：${item.originalEnd}` : null]).filter(Boolean), marker.tasks.map(item => item.note).filter(Boolean).join(" / ") || "无备注"],
        editTarget: null
      };
      return <div key={`${day.key}-${marker.key}`} className="timeline-overlap-marker strong" style={{
        top: `${marker.topPx}px`,
        height: `${Math.max(4, marker.heightPx)}px`,
        background: marker.background
      }} onMouseEnter={event => onHover(event, overlapHoverDetail)} onMouseMove={onHoverMove} onMouseLeave={onHoverEnd} />;
    })}
    </div>;
});
export default TimelineDayColumn;
