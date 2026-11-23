import CategorySelect from "./CategorySelect";
import { planScaleMap } from "../model/constants";
import { getPlanAxisPosition } from "../model/dates";
import { mapPlanState, buildPlanSegmentFill, isPlanTerminalStatus } from "../model/plans";
export default function PlanPanel({
  planCategoryFilter,
  setPlanCategoryFilter,
  planCategoryOptions,
  showInactivePlanRows,
  setShowInactivePlanRows,
  showCompletedPlanRows,
  setShowCompletedPlanRows,
  showAbandonedPlanRows,
  setShowAbandonedPlanRows,
  planScale,
  setPlanScale,
  planScrollRef,
  handleHorizontalWheel,
  planColumnCount,
  planUnitWidth,
  planAxis,
  beijingNow,
  preparedPlanRows,
  openHoverCard,
  moveHoverCard,
  closeHoverCard
}) {
  return <article className="panel plan-panel">
            <div className="panel-head">
              <h2>计划轨道总览</h2>
              <div className="panel-controls">
                <div className="category-filter">
                  <span>大类</span>
                  <CategorySelect value={planCategoryFilter} options={planCategoryOptions} onChange={setPlanCategoryFilter} />
                </div>
                <label className="inline-toggle">
                  <input type="checkbox" checked={showInactivePlanRows} onChange={event => setShowInactivePlanRows(event.target.checked)} />
                  <span className="inline-toggle-box" aria-hidden="true" />
                  <span>展开非活跃计划</span>
                </label>
                <label className="inline-toggle">
                  <input type="checkbox" checked={showCompletedPlanRows} onChange={event => setShowCompletedPlanRows(event.target.checked)} />
                  <span className="inline-toggle-box" aria-hidden="true" />
                  <span>展开已完成计划</span>
                </label>
                <label className="inline-toggle">
                  <input type="checkbox" checked={showAbandonedPlanRows} onChange={event => setShowAbandonedPlanRows(event.target.checked)} />
                  <span className="inline-toggle-box" aria-hidden="true" />
                  <span>展开已废弃计划</span>
                </label>
                <div className="scale-switch" role="tablist" aria-label="计划轨道尺度">
                  {Object.entries(planScaleMap).map(([key, value]) => <button key={key} type="button" className={`scale-btn ${planScale === key ? "active" : ""}`} onClick={() => setPlanScale(key)}>
                      {value.label}
                    </button>)}
                </div>
              </div>
            </div>

    <div className="plan-board" style={{ "--row-count": preparedPlanRows.length + 1 }}>
      <div className="plan-names">
        <div className="plan-side-head">计划</div>
        {preparedPlanRows.map(({ plan, displayColor, planHoverDetail }) => (
          <div key={plan.id} className={`plan-label ${mapPlanState(plan.currentStatus)}`}
            style={{ "--plan-color": displayColor }} onMouseEnter={event => openHoverCard(event, planHoverDetail)}
            onMouseMove={moveHoverCard} onMouseLeave={closeHoverCard}>
            <strong>{plan.displayTaskName}</strong>
            <span>{plan.displayMajor} · {plan.displayMinor}</span>
          </div>
        ))}
      </div>
      <div className="plan-scroll" ref={planScrollRef} onWheel={handleHorizontalWheel} style={{
        "--axis-width": `${planColumnCount * planUnitWidth}px`,
        "--unit-width": `${planUnitWidth}px`,
        "--today-position": `${getPlanAxisPosition(new Date(beijingNow.year, beijingNow.month - 1, beijingNow.day), planAxis, planUnitWidth)}px`
      }}>
        <div className="plan-header">
          {planAxis.map(axis => <div key={axis.key} className={`plan-day-head ${axis.isToday ? "today" : ""}`}>{axis.label}</div>)}
        </div>
        {preparedPlanRows.map(({ plan, displayColor, effectiveStartDate, dueIndex, startCenter, endCenter, planSegments }) => (
          <div key={plan.id} className="plan-track" style={{ "--plan-color": displayColor }}>
            {dueIndex !== null && dueIndex >= 0 && dueIndex < planColumnCount && (
              <div className="plan-due-cell" style={{ left: dueIndex * planUnitWidth, width: planUnitWidth }} />
            )}
            {planSegments.map((segment, index) => {
              if (segment.hideBar) return null;
              const start = getPlanAxisPosition(index === 0 ? effectiveStartDate : segment.startDate, planAxis, planUnitWidth);
              const end = getPlanAxisPosition(segment.endDate, planAxis, planUnitWidth);
              return <div key={`${segment.startDate.toISOString()}-${segment.status}`} className={`plan-bar ${mapPlanState(segment.status)}`} style={{
                left: start, width: Math.max(end - start, 4),
                "--plan-segment-fill": buildPlanSegmentFill(displayColor, segment.progress, segment.status)
              }} />;
            })}
            <div className="plan-node start" style={{ left: startCenter - 9 }} />
            {isPlanTerminalStatus(plan.currentStatus) && <div className="plan-node end" style={{ left: endCenter - 9 }} />}
          </div>
        ))}
      </div>
    </div>
  </article>;
}
