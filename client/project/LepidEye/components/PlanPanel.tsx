import type { components } from "@/client/api/generated/schema";
import type { Detail, useHoverCard } from "../hooks/useHoverCard";
import { memo, useMemo, useState } from "react";
import { planScales, planPastDays, planFutureDays } from "../model/constants";
import { calendarAxis, getPlanAxisPosition, findPlanAxisIndex, parseLocalDate } from "../model/dates";
import { ABANDONED_PLAN_COLOR, buildPlanSegmentFill, isPlanTerminalStatus, statusLabel } from "../model/plans";
import { useRead } from "../hooks/useRead";
import { CategoryFilter, ScaleSwitch, Pagination, ReadStatus } from "./PanelControls";

const toggles = { inactive: "非活跃", done: "已完成", abandoned: "已废弃" };
function planDetail(p: components["schemas"]["Plan"]): Detail {
  return { type: "plan", id: p.id, title: p.displayTaskName, lines: [
    `大类：${p.displayMajor}`, `小类：${p.displayMinor}`, `状态：${statusLabel(p.currentStatus)}`, `进度：${p.progress}%`,
    `起始：${p.startDate}`, `截止：${p.expectedDueDate ?? "未设置"}`,
    `结束：${isPlanTerminalStatus(p.currentStatus) ? p.completedAt ?? "未记录" : "未结束"}`, p.displayNote || "无备注",
  ] };
}
export default memo(function PlanPanel({ today, show, leave, revision }: { today: number; revision: number } & Pick<ReturnType<typeof useHoverCard>, "show" | "leave">) {
  const [category, setCategory] = useState("");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ page: String(page), category });
  for (const status of ["primary", "active", ...expanded]) params.append("status", status);
  const query = useRead<components["schemas"]["PlanPage"]>("plans?" + params, today, revision);
  const rows = query.data?.items ?? [];
  const [scale, setScale] = useState("day");
  const width = planScales.find(o => o.value === scale)!.width;
  const axis = useMemo(() => calendarAxis(new Date(today), planPastDays, planFutureDays, scale), [today, scale]);
  const color = (p: components["schemas"]["Plan"]) => p.currentStatus === "abandoned" ? ABANDONED_PLAN_COLOR : p.color;
  const position = (date: Date) => getPlanAxisPosition(date, axis, width);
  return <article className="panel plan-panel">
    <div className="panel-head"><h2>计划轨道总览</h2>
      <div className="panel-controls">
        <CategoryFilter category={category} categories={query.data?.categories} onChange={value => { setCategory(value); setPage(1); }} />
        {Object.entries(toggles).map(([status, label]) => <label key={status} className="inline-toggle">
          <input type="checkbox" checked={expanded.includes(status)} onChange={e => {
            setExpanded(e.target.checked ? [...expanded, status] : expanded.filter(s => s !== status)); setPage(1);
          }} />
          <span>展开{label}计划</span>
        </label>)}
        <ScaleSwitch label="计划轨道尺度" value={scale} options={planScales} onChange={setScale} />
      </div>
    </div>
    <ReadStatus query={query} />
    <div className="plan-board" style={{ "--row-count": rows.length + 1 }}>
      <div className="plan-names"><div className="plan-side-head">计划</div>
        {rows.map(p => <div key={p.id} className={`plan-label ${p.currentStatus}`} style={{ "--plan-color": color(p)! }}
          onMouseEnter={e => show(e, planDetail(p))} onMouseLeave={leave}>
          <strong>{p.displayTaskName}</strong><span>{p.displayMajor} · {p.displayMinor}</span>
        </div>)}
      </div>
      <div className="plan-scroll" style={{ "--axis-width": axis.length * width + "px", "--unit-width": width + "px", "--today-position": position(new Date(today)) + "px" }}>
        <div className="plan-header">{axis.map(d => <div key={d.key} className={d.isToday ? "plan-day-head today" : "plan-day-head"}>{d.label}</div>)}</div>
        {rows.map(p => {
          const start = parseLocalDate(p.startDate);
          const terminal = isPlanTerminalStatus(p.currentStatus);
          const end = terminal ? parseLocalDate(p.completedAt ?? p.expectedDueDate ?? p.startDate) : new Date(today);
          const left = position(new Date(Math.min(+start, today)));
          const due = p.expectedDueDate ? findPlanAxisIndex(parseLocalDate(p.expectedDueDate), axis) : -1;
          return <div key={p.id} className="plan-track" style={{ "--plan-color": color(p)! }}>
            {due >= 0 && <div className="plan-due-cell" style={{ left: due * width, width }} />}
            {p.segments.map(s => {
              const x = s.first ? left : position(parseLocalDate(s.start));
              return <div key={s.start} className={`plan-bar ${s.status}`} style={{ left: x, width: Math.max(position(parseLocalDate(s.end)) - x, 4),
                "--plan-segment-fill": buildPlanSegmentFill(color(p), s.progress, s.status) }} />;
            })}
            <div className="plan-node start" style={{ left: left - 9 }} />
            {terminal && <div className="plan-node end" style={{ left: position(end) - 9 }} />}
          </div>;
        })}
      </div>
    </div>
    <Pagination page={page} hasMore={query.data?.hasMore} onChange={setPage} />
  </article>;
});
