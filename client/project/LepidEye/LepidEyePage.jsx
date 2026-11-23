"use client";

import { useEditor } from "./hooks/useEditor";
import { getPermissionMatrix, sanitizeEventForMode, sanitizePlanForMode } from "./model/visibility";
import { getBeijingNow, getPlanPeriodStart, addPlanPeriods, getPlanPeriodLabel, addDays, formatDateLabel, parseLocalDate, findPlanAxisIndex, getPlanAxisPosition } from "./model/dates";
import { planScaleMap, planPastDays, planFutureDays, timelinePastDays, timelineDayWidth, timelineRowHeight, timelineFutureDays } from "./model/constants";
import { buildPlanSnapshot, isPlanTerminalStatus, ABANDONED_PLAN_COLOR, buildPlanTrackSegments, statusLabel } from "./model/plans";
import { collectCategoryOptions, getEventAnchorTime, getPlanAnchorTime } from "./model/selectors";
import { buildStatsForRange } from "./model/statistics";
import { expandTimelineEvents, buildTimelineEventCards, buildTimelineOverlapMarkers } from "./model/timeline";
import HoverCard from "./components/HoverCard";
import StatisticsPanel from "./components/StatisticsPanel";
import PlanPanel from "./components/PlanPanel";
import TimelinePanel from "./components/TimelinePanel";
import IntroductionPanel from "./components/IntroductionPanel";
import EditorDialog from "./components/EditorDialog";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReturnMenus from "@/client/shared/components/ReturnMenus";
import ButterflyBackground from "@/client/project/LepidEye/components/ButterflyBackground";
import SceneBackground from "@/client/project/LepidEye/components/SceneBackground";
import "@/client/project/LepidEye/styles/index.css";
import { useTheme } from "@/client/shared/state/theme";
export default function MainProjectPage({
  projects,
  bootstrap,
  editorKey,
  viewerName = ""
}) {
  const {
    isDarkMode
  } = useTheme();
  const descriptionFile = projects.find(file => file.filename === "description");
  const description = descriptionFile?.content ?? "文档暂未接入。";
  const panelDescription = description.replace(/^# .*\n+/u, "");
  const introLines = panelDescription.split(/\n+/u).map(line => line.replace(/^[-*]\s*/u, "").trim()).filter(Boolean).slice(0, 2);
  const accessLevel = bootstrap.accessLevel ?? "low";
  const isCreator = accessLevel === "creator";
  const permissionMatrix = getPermissionMatrix(accessLevel);
  const [beijingNow, setBeijingNow] = useState(() => getBeijingNow());
  const timelineScrollRef = useRef(null);
  const planScrollRef = useRef(null);
  const hoverCloseTimerRef = useRef(null);
  const [planScale, setPlanScale] = useState("day");
  const [statsRangeDays, setStatsRangeDays] = useState(7);
  const [eventCategoryFilter, setEventCategoryFilter] = useState("全部大类");
  const [planCategoryFilter, setPlanCategoryFilter] = useState("全部大类");
  const [showInactivePlanRows, setShowInactivePlanRows] = useState(false);
  const [showCompletedPlanRows, setShowCompletedPlanRows] = useState(false);
  const [showAbandonedPlanRows, setShowAbandonedPlanRows] = useState(false);
  const [hoverCard, setHoverCard] = useState(null);
  const [timelinePanelHeight, setTimelinePanelHeight] = useState(null);
  const docPanelRef = useRef(null);
  const timelinePanelRef = useRef(null);
  useEffect(() => {
    const timer = window.setInterval(() => {
      setBeijingNow(getBeijingNow());
    }, 60000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const docPanel = docPanelRef.current;
    if (!docPanel) return undefined;
    const updateTimelinePanelHeight = () => {
      if (window.innerWidth <= 960) {
        setTimelinePanelHeight(null);
        return;
      }
      setTimelinePanelHeight(docPanel.getBoundingClientRect().height);
    };
    updateTimelinePanelHeight();
    const observer = new ResizeObserver(() => {
      updateTimelinePanelHeight();
    });
    observer.observe(docPanel);
    window.addEventListener("resize", updateTimelinePanelHeight);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateTimelinePanelHeight);
    };
  }, [introLines.length, permissionMatrix.length, viewerName, editorKey]);
  const planScaleConfig = planScaleMap[planScale];
  const planColumnCount = planPastDays + planFutureDays + 1;
  const planUnitWidth = planScaleConfig.width;
  const visibleEvents = useMemo(() => bootstrap.events.map(event => sanitizeEventForMode(event, accessLevel)).filter(Boolean), [accessLevel, bootstrap.events]);
  const planNodesByPlanId = useMemo(() => {
    const grouped = new Map();
    (bootstrap.planNodes ?? []).forEach(node => {
      const current = grouped.get(node.plan_id) ?? [];
      current.push(node);
      grouped.set(node.plan_id, current);
    });
    return grouped;
  }, [bootstrap.planNodes]);
  const visiblePlans = useMemo(() => bootstrap.plans.map(plan => sanitizePlanForMode(plan, accessLevel)).filter(Boolean).map(plan => {
    const nodes = planNodesByPlanId.get(plan.id) ?? [];
    return {
      ...plan,
      nodes,
      ...buildPlanSnapshot(plan, nodes)
    };
  }), [accessLevel, bootstrap.plans, planNodesByPlanId]);
  const eventCategoryCatalog = useMemo(() => collectCategoryOptions(bootstrap.events), [bootstrap.events]);
  const planCategoryCatalog = useMemo(() => collectCategoryOptions(bootstrap.plans), [bootstrap.plans]);
  const editableEvents = useMemo(() => bootstrap.events.map(event => ({
    ...event,
    anchorTime: getEventAnchorTime(event)
  })), [bootstrap.events]);
  const editablePlans = useMemo(() => bootstrap.plans.map(plan => {
    const nodes = planNodesByPlanId.get(plan.id) ?? [];
    const snapshot = buildPlanSnapshot(plan, nodes);
    return {
      ...plan,
      nodes,
      ...snapshot,
      anchorTime: getPlanAnchorTime({
        ...plan,
        completed_at: snapshot.completedAt
      })
    };
  }), [bootstrap.plans, planNodesByPlanId]);
  const eventCategoryOptions = useMemo(() => ["全部大类", ...new Set(visibleEvents.map(event => event.displayMajor))], [visibleEvents]);
  const planCategoryOptions = useMemo(() => ["全部大类", ...new Set(visiblePlans.map(plan => plan.displayMajor))], [visiblePlans]);
  const filteredEvents = useMemo(() => eventCategoryFilter === "全部大类" ? visibleEvents : visibleEvents.filter(event => event.displayMajor === eventCategoryFilter), [eventCategoryFilter, visibleEvents]);
  const filteredPlans = useMemo(() => planCategoryFilter === "全部大类" ? visiblePlans : visiblePlans.filter(plan => plan.displayMajor === planCategoryFilter), [planCategoryFilter, visiblePlans]);
  const statsData = useMemo(() => {
    const nowDate = new Date(beijingNow.year, beijingNow.month - 1, beijingNow.day, beijingNow.hour, beijingNow.minute, 0, 0);
    return buildStatsForRange(visibleEvents, visiblePlans, statsRangeDays, nowDate);
  }, [beijingNow.day, beijingNow.hour, beijingNow.minute, beijingNow.month, beijingNow.year, statsRangeDays, visibleEvents, visiblePlans]);
  useEffect(() => {
    if (!eventCategoryOptions.includes(eventCategoryFilter)) {
      setEventCategoryFilter("全部大类");
    }
  }, [eventCategoryFilter, eventCategoryOptions]);
  useEffect(() => {
    if (!planCategoryOptions.includes(planCategoryFilter)) {
      setPlanCategoryFilter("全部大类");
    }
  }, [planCategoryFilter, planCategoryOptions]);
  useEffect(() => {
    const container = timelineScrollRef.current;
    if (!container) return;
    const nextLeft = Math.max(0, timelinePastDays * timelineDayWidth + timelineDayWidth / 2 - container.clientWidth / 2);
    const nextTop = Math.max(0, beijingNow.hour * timelineRowHeight + timelineRowHeight / 2 - container.clientHeight / 2);
    const frameId = window.requestAnimationFrame(() => {
      container.scrollLeft = nextLeft;
      container.scrollTop = nextTop;
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [beijingNow.day, beijingNow.hour, beijingNow.month, beijingNow.year]);
  const openHoverCard = useCallback((event, detail) => {
    if (hoverCloseTimerRef.current) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
    const viewportWidth = typeof window === "undefined" ? 1440 : window.innerWidth;
    const viewportHeight = typeof window === "undefined" ? 900 : window.innerHeight;
    const targetRect = event.currentTarget instanceof Element ? event.currentTarget.getBoundingClientRect() : null;
    const tooltipWidth = 292;
    const tooltipHeight = 228;
    const preferredX = targetRect ? targetRect.right + 12 : event.clientX + 18;
    const fallbackLeft = targetRect ? targetRect.left - tooltipWidth - 12 : 16;
    const anchoredX = preferredX + tooltipWidth <= viewportWidth - 12 ? preferredX : Math.max(12, fallbackLeft);
    const preferredY = targetRect ? targetRect.top + Math.min(18, Math.max(8, targetRect.height / 3)) : event.clientY - 12;
    setHoverCard({
      ...detail,
      x: anchoredX,
      y: Math.max(12, Math.min(preferredY, viewportHeight - tooltipHeight))
    });
  }, []);
  const moveHoverCard = useCallback(event => {
    setHoverCard(current => current);
  }, []);
  const closeHoverCard = useCallback(() => {
    if (typeof window === "undefined") {
      setHoverCard(null);
      return;
    }
    if (hoverCloseTimerRef.current) {
      window.clearTimeout(hoverCloseTimerRef.current);
    }
    hoverCloseTimerRef.current = window.setTimeout(() => {
      setHoverCard(null);
      hoverCloseTimerRef.current = null;
    }, 120);
  }, []);
  const keepHoverCardOpen = useCallback(() => {
    if (hoverCloseTimerRef.current) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);
  function handleHorizontalWheel(event) {
    const container = event.currentTarget;
    if (!container || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const target = event.target;
    const forceHorizontal = target instanceof Element && Boolean(target.closest(".timeline-header, .plan-header"));
    if (forceHorizontal || event.shiftKey || container.scrollHeight <= container.clientHeight + 2) {
      container.scrollLeft += event.deltaY;
      event.preventDefault();
    }
  }
  const planAxis = useMemo(() => {
    const today = new Date(beijingNow.year, beijingNow.month - 1, beijingNow.day);
    const currentPeriodStart = getPlanPeriodStart(today, planScale);
    return Array.from({
      length: planColumnCount
    }, (_, index) => {
      const rawOffset = index - planPastDays;
      const startDate = addPlanPeriods(currentPeriodStart, planScale, rawOffset);
      const endDate = addPlanPeriods(startDate, planScale, 1);
      const isToday = today >= startDate && today < endDate;
      return {
        key: `${planScale}-${index}-${startDate.toISOString()}`,
        rawOffset,
        label: getPlanPeriodLabel(startDate, planScale),
        startDate,
        endDate,
        isToday
      };
    });
  }, [beijingNow.day, beijingNow.month, beijingNow.year, planColumnCount, planScale]);
  const timelineDays = useMemo(() => {
    const base = new Date(beijingNow.year, beijingNow.month - 1, beijingNow.day);
    return Array.from({
      length: timelinePastDays + timelineFutureDays + 1
    }, (_, index) => {
      const offset = index - timelinePastDays;
      const date = addDays(base, offset);
      return {
        key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
        label: formatDateLabel(date),
        offset,
        isToday: offset === 0
      };
    });
  }, [beijingNow.day, beijingNow.month, beijingNow.year]);
  const timelineTasks = useMemo(() => {
    const rangeStart = new Date(beijingNow.year, beijingNow.month - 1, beijingNow.day, 0, 0, 0, 0);
    const visibleStart = addDays(rangeStart, -timelinePastDays);
    const visibleEnd = addDays(rangeStart, timelineFutureDays + 1);
    return expandTimelineEvents(filteredEvents, visibleStart, visibleEnd, timelinePastDays);
  }, [beijingNow.day, beijingNow.month, beijingNow.year, filteredEvents]);
  const timelineDayTasks = useMemo(() => {
    const grouped = Array.from({
      length: timelineDays.length
    }, () => []);
    timelineTasks.forEach(task => {
      if (task.dayIndex >= 0 && task.dayIndex < grouped.length) {
        grouped[task.dayIndex].push(task);
      }
    });
    return grouped;
  }, [timelineDays.length, timelineTasks]);
  const timelineDayLayouts = useMemo(() => timelineDays.map((day, dayIndex) => {
    const dayTasks = timelineDayTasks[dayIndex] ?? [];
    return {
      day,
      dayIndex,
      cards: buildTimelineEventCards(dayTasks),
      overlapMarkers: buildTimelineOverlapMarkers(dayTasks)
    };
  }), [timelineDayTasks, timelineDays]);
  const sortedPlans = useMemo(() => {
    const stateOrder = {
      primary: 0,
      active: 1,
      inactive: 2,
      abandoned: 3,
      done: 4
    };
    const visiblePlanRows = filteredPlans.filter(plan => {
      if (!showInactivePlanRows && plan.currentStatus === "inactive") return false;
      if (!showCompletedPlanRows && plan.currentStatus === "done") return false;
      if (!showAbandonedPlanRows && plan.currentStatus === "abandoned") return false;
      return true;
    });
    return [...visiblePlanRows].sort((a, b) => {
      const stateDiff = (stateOrder[a.currentStatus] ?? 9) - (stateOrder[b.currentStatus] ?? 9);
      if (stateDiff !== 0) return stateDiff;
      return a.start_date.localeCompare(b.start_date);
    });
  }, [filteredPlans, showAbandonedPlanRows, showCompletedPlanRows, showInactivePlanRows]);
  const preparedPlanRows = useMemo(() => {
    const today = new Date(beijingNow.year, beijingNow.month - 1, beijingNow.day);
    return sortedPlans.map(plan => {
      const startDate = parseLocalDate(plan.start_date);
      const expectedDueDate = plan.expected_due_date ? parseLocalDate(plan.expected_due_date) : null;
      const completedAt = plan.completedAt ? parseLocalDate(plan.completedAt) : null;
      const isRunningState = !isPlanTerminalStatus(plan.currentStatus);
      const effectiveStartDate = startDate > today ? today : startDate;
      const displayEndDate = isRunningState ? today : completedAt ?? expectedDueDate ?? startDate;
      const displayColor = plan.currentStatus === "abandoned" ? ABANDONED_PLAN_COLOR : plan.color;
      return {
        plan,
        displayColor,
        effectiveStartDate,
        dueIndex: expectedDueDate ? findPlanAxisIndex(expectedDueDate, planAxis) : null,
        startCenter: getPlanAxisPosition(effectiveStartDate, planAxis, planUnitWidth),
        endCenter: getPlanAxisPosition(displayEndDate, planAxis, planUnitWidth),
        planSegments: buildPlanTrackSegments(plan, displayEndDate),
        planHoverDetail: {
          type: "plan",
          title: plan.displayTaskName,
          lines: [`大类：${plan.displayMajor}`, `小类：${plan.displayMinor}`, `状态：${statusLabel(plan.currentStatus)}`, `进度：${plan.currentProgress}%`, `起始：${plan.start_date}`, `截止：${plan.expected_due_date ?? "未设置"}`, `结束：${isPlanTerminalStatus(plan.currentStatus) ? plan.completedAt ?? "未记录" : "未结束"}`, plan.displayNote || "无备注"],
          editTarget: isCreator ? {
            entity: "plan",
            id: plan.id
          } : null
        }
      };
    });
  }, [beijingNow.day, beijingNow.month, beijingNow.year, isCreator, planAxis, planUnitWidth, sortedPlans]);
  const {
    isSubmitting,
    activeDialog,
    dialogError,
    selectorSort,
    setSelectorSort,
    selectorAddKind,
    setSelectorAddKind,
    selectorFilters,
    setSelectorFilters,
    selectorOpenGroups,
    setSelectorOpenGroups,
    selectorShowInactiveGroups,
    setSelectorShowInactiveGroups,
    eventDraft,
    setEventDraft,
    planDraft,
    setPlanDraft,
    openEditorFromRecord,
    openDialog,
    closeDialog,
    handleEventMajorModeChange,
    handlePlanMajorModeChange,
    applyEventTaskPreset,
    updatePlanNodeDraft,
    addPlanNodeDraft,
    syncFirstPlanNodeDate,
    removePlanNodeDraft,
    submitEvent,
    submitPlan,
    deleteCurrentRecord,
    currentSelectorEntity,
    selectorKindOptions,
    selectorGroups,
    eventMinorOptions,
    eventTaskNameOptions,
    planMinorOptions,
    isEventDialog,
    isPlanDialog,
    isSelectorDialog,
    activeEventRecord,
    activePlanRecord
  } = useEditor({
    eventCategoryCatalog,
    planCategoryCatalog,
    beijingNow,
    editableEvents,
    editablePlans,
    editorKey
  });
  return <main className={`lepid-eye-shell ${isDarkMode ? "dark" : "light"}`} style={{
    "--timeline-row-height": `${timelineRowHeight}px`,
    "--timeline-day-width": `${timelineDayWidth}px`
  }}>
      <ButterflyBackground />
      <ReturnMenus />

      <SceneBackground isDarkMode={isDarkMode} />

      <div className="page-body">
        <section className="grid-layout">
          <IntroductionPanel docPanelRef={docPanelRef} introLines={introLines} accessLevel={accessLevel} viewerName={viewerName} isCreator={isCreator} openDialog={openDialog} isSubmitting={isSubmitting} permissionMatrix={permissionMatrix} />

          <TimelinePanel timelinePanelRef={timelinePanelRef} timelinePanelHeight={timelinePanelHeight} eventCategoryFilter={eventCategoryFilter} setEventCategoryFilter={setEventCategoryFilter} eventCategoryOptions={eventCategoryOptions} timelineScrollRef={timelineScrollRef} handleHorizontalWheel={handleHorizontalWheel} timelineDays={timelineDays} beijingNow={beijingNow} timelineDayLayouts={timelineDayLayouts} isCreator={isCreator} openHoverCard={openHoverCard} moveHoverCard={moveHoverCard} closeHoverCard={closeHoverCard} />

          <PlanPanel planCategoryFilter={planCategoryFilter} setPlanCategoryFilter={setPlanCategoryFilter} planCategoryOptions={planCategoryOptions} showInactivePlanRows={showInactivePlanRows} setShowInactivePlanRows={setShowInactivePlanRows} showCompletedPlanRows={showCompletedPlanRows} setShowCompletedPlanRows={setShowCompletedPlanRows} showAbandonedPlanRows={showAbandonedPlanRows} setShowAbandonedPlanRows={setShowAbandonedPlanRows} planScale={planScale} setPlanScale={setPlanScale} planScrollRef={planScrollRef} handleHorizontalWheel={handleHorizontalWheel} planColumnCount={planColumnCount} planUnitWidth={planUnitWidth} planAxis={planAxis} beijingNow={beijingNow} preparedPlanRows={preparedPlanRows} openHoverCard={openHoverCard} moveHoverCard={moveHoverCard} closeHoverCard={closeHoverCard} />

          <div className="bottom-row">
            <StatisticsPanel statsRangeDays={statsRangeDays} setStatsRangeDays={setStatsRangeDays} statsData={statsData} isDarkMode={isDarkMode} />

            <article className="panel ai-panel">
              <div className="panel-head">
                <h2>AI 分析</h2>
              </div>
              <div className="ai-placeholder">{bootstrap.aiStatus}</div>
            </article>
          </div>
        </section>
      </div>

      {hoverCard && <HoverCard hoverCard={hoverCard} keepHoverCardOpen={keepHoverCardOpen} closeHoverCard={closeHoverCard} isCreator={isCreator} openEditorFromRecord={openEditorFromRecord} setHoverCard={setHoverCard} />}

      {activeDialog && <EditorDialog closeDialog={closeDialog} activeDialog={activeDialog} isSubmitting={isSubmitting} isSelectorDialog={isSelectorDialog} selectorAddKind={selectorAddKind} setSelectorAddKind={setSelectorAddKind} selectorKindOptions={selectorKindOptions} setSelectorFilters={setSelectorFilters} currentSelectorEntity={currentSelectorEntity} planCategoryCatalog={planCategoryCatalog} eventCategoryCatalog={eventCategoryCatalog} selectorSort={selectorSort} setSelectorSort={setSelectorSort} selectorFilters={selectorFilters} selectorGroups={selectorGroups} selectorShowInactiveGroups={selectorShowInactiveGroups} setSelectorOpenGroups={setSelectorOpenGroups} setSelectorShowInactiveGroups={setSelectorShowInactiveGroups} selectorOpenGroups={selectorOpenGroups} openEditorFromRecord={openEditorFromRecord} isEventDialog={isEventDialog} activeEventRecord={activeEventRecord} eventDraft={eventDraft} handleEventMajorModeChange={handleEventMajorModeChange} setEventDraft={setEventDraft} eventMinorOptions={eventMinorOptions} applyEventTaskPreset={applyEventTaskPreset} eventTaskNameOptions={eventTaskNameOptions} isPlanDialog={isPlanDialog} activePlanRecord={activePlanRecord} planDraft={planDraft} handlePlanMajorModeChange={handlePlanMajorModeChange} setPlanDraft={setPlanDraft} planMinorOptions={planMinorOptions} syncFirstPlanNodeDate={syncFirstPlanNodeDate} addPlanNodeDraft={addPlanNodeDraft} removePlanNodeDraft={removePlanNodeDraft} updatePlanNodeDraft={updatePlanNodeDraft} dialogError={dialogError} deleteCurrentRecord={deleteCurrentRecord} submitEvent={submitEvent} submitPlan={submitPlan} />}

    </main>;
}
