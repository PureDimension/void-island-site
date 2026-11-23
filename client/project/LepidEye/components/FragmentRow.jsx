import { memo } from "react";
const FragmentRow = memo(function FragmentRow({
  hour,
  days,
  currentHour
}) {
  return <>
      <div className="timeline-hour">{String(hour).padStart(2, "0")}:00</div>
      {days.map((day, dayIndex) => {
      const isPast = day.offset < 0 || day.offset === 0 && hour < currentHour;
      const isToday = day.offset === 0;
      const isCurrent = day.offset === 0 && hour === currentHour;
      return <div key={`${day.key}-${hour}`} className={`timeline-cell ${isPast ? "past" : ""} ${isToday ? "today" : ""} ${isCurrent ? "current" : ""}`} />;
    })}
    </>;
});
export default FragmentRow;
