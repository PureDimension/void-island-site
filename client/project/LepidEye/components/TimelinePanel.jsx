import CategorySelect from "./CategorySelect";
import { timelineHourLabelWidth, timelineDayWidth, timelineRowHeight } from "../model/constants";
import FragmentRow from "./FragmentRow";
import TimelineDayColumn from "./TimelineDayColumn";
export default function TimelinePanel({
  timelinePanelRef,
  timelinePanelHeight,
  eventCategoryFilter,
  setEventCategoryFilter,
  eventCategoryOptions,
  timelineScrollRef,
  handleHorizontalWheel,
  timelineDays,
  beijingNow,
  timelineDayLayouts,
  isCreator,
  openHoverCard,
  moveHoverCard,
  closeHoverCard
}) {
  return <article ref={timelinePanelRef} className="panel timeline-panel" style={timelinePanelHeight ? {
    height: `${timelinePanelHeight}px`
  } : undefined}>
            <div className="panel-head">
              <h2>事务规划时间轴</h2>
              <div className="panel-controls">
                <div className="category-filter">
                  <span>大类</span>
                  <CategorySelect value={eventCategoryFilter} options={eventCategoryOptions} onChange={setEventCategoryFilter} />
                </div>
                <span>北京时间</span>
              </div>
            </div>

            <div className="timeline-scroll compact" ref={timelineScrollRef} onWheel={handleHorizontalWheel}>
              <div className="timeline-header" style={{
        gridTemplateColumns: `${timelineHourLabelWidth}px repeat(${timelineDays.length}, ${timelineDayWidth}px)`
      }}>
                <div className="timeline-head-side">北京时间</div>
                {timelineDays.map(day => <div key={day.key} className={`timeline-day-head ${day.isToday ? "today" : ""}`}>
                    {day.label}
                  </div>)}
              </div>

              <div className="timeline-grid" style={{
        gridTemplateColumns: `${timelineHourLabelWidth}px repeat(${timelineDays.length}, ${timelineDayWidth}px)`
      }}>
                {Array.from({
          length: 24
        }, (_, hour) => <FragmentRow key={hour} hour={hour} days={timelineDays} currentHour={beijingNow.hour} />)}
                <div className="timeline-event-layer" style={{
          left: `${timelineHourLabelWidth}px`,
          width: `${timelineDays.length * timelineDayWidth}px`,
          height: `${24 * timelineRowHeight}px`
        }}>
                  {timelineDayLayouts.map(({
            day,
            dayIndex,
            cards,
            overlapMarkers
          }) => <TimelineDayColumn key={day.key} day={day} dayIndex={dayIndex} cards={cards} overlapMarkers={overlapMarkers} isCreator={isCreator} onHover={openHoverCard} onHoverMove={moveHoverCard} onHoverEnd={closeHoverCard} />)}
                </div>
              </div>
            </div>
          </article>;
}
