import type { components } from "@/client/api/generated/schema";
import type { useHoverCard } from "../hooks/useHoverCard";
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { timelineHourLabelWidth, timelineDayWidth, timelineRowHeight } from "../model/constants";
import { formatDateField } from "../model/dates";
import { buildTimelineEventCards, buildTimelineOverlapMarkers } from "../model/timeline";
import { CategoryFilter, ReadStatus } from "./PanelControls";
import TimelineDayColumn from "./TimelineDayColumn";
import { useRead } from "../hooks/useRead";
import { readPanel } from "../api";

type Timeline = components["schemas"]["Timeline"];
type HoverHandlers = Pick<ReturnType<typeof useHoverCard>, "show" | "leave">;
type Side = "previous" | "next";

export default function TimelinePanel({ today, revision, ...props }: { today: number; hour: number; revision: number } & HoverHandlers) {
  const [category, setCategory] = useState("");
  const query = useRead<Timeline>("timeline?" + new URLSearchParams({ category }), today, revision);
  return <article className="panel timeline-panel">
    <div className="panel-head"><h2>事务规划时间轴</h2>
      <div className="panel-controls"><CategoryFilter category={category} categories={query.data?.categories}
        onChange={setCategory} /><span>北京时间</span></div>
    </div>
    <ReadStatus query={query} />
    {query.data && <TimelineWindow key={category + query.data.days[0].date} initial={query.data}
      category={category} today={formatDateField(new Date(today))} {...props} />}
  </article>;
}
function layout(page: Timeline) {
  return { ...page, days: page.days.map(({ date, tasks }) => ({ date,
    cards: buildTimelineEventCards(tasks), overlapMarkers: buildTimelineOverlapMarkers(tasks) })) };
}

function TimelineWindow({ initial, category, today, hour, show, leave }: { initial: Timeline; category: string; today: string; hour: number } & HoverHandlers) {
  const scroll = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState(() => [initial]);
  const [error, setError] = useState<Side | "refresh" | "">("");
  const [retryCount, setRetryCount] = useState(0);
  const latestPages = useRef(pages);
  const requests = useRef(new Set<string>());
  const controller = useRef<AbortController | null>(null);
  const readRange = useCallback((start: string, signal: AbortSignal) =>
    readPanel<Timeline>("timeline?" + new URLSearchParams({ category, start }), signal), [category]);
  useEffect(() => {
    const request = new AbortController();
    controller.current = request;
    const { signal } = request;
    const loaded = latestPages.current;
    const firstDate = initial.days[0].date;
    if (loaded.length === 1) {
      if (loaded[0] !== initial) setPages([initial]);
    } else {
      setError("");
      Promise.all(loaded.map(page => {
        const start = page.days[0].date;
        return start === firstDate ? initial : readRange(start, signal);
      })).then(result => {
        if (signal.aborted) return;
        const byDate = new Map(result.map(page => [page.days[0].date, page]));
        setPages(existing => existing.map(page => byDate.get(page.days[0].date) ?? page));
      }).catch(() => { if (!signal.aborted) setError("refresh"); });
    }
    return () => request.abort();
  }, [initial, readRange, retryCount]);
  const days = useMemo(() => pages.flatMap(page => layout(page).days), [pages]);
  const first = pages[0], last = pages.at(-1)!;
  const firstDate = first.days[0].date;
  const previousFirst = useRef<string | null>(null);
  const lastLeft = useRef(0);
  const startHour = useRef(hour);
  useLayoutEffect(() => {
    latestPages.current = pages;
    const el = scroll.current!;
    if (previousFirst.current === null) {
      const index = first.days.findIndex(day => day.date === today);
      el.scrollLeft = timelineHourLabelWidth + (Math.max(0, index) + .5) * timelineDayWidth - el.clientWidth / 2;
      el.scrollTop = (startHour.current + .5) * timelineRowHeight - el.clientHeight / 2;
    } else if (firstDate !== previousFirst.current) {
      el.scrollLeft += first.days.length * timelineDayWidth;
    }
    previousFirst.current = firstDate;
    lastLeft.current = el.scrollLeft;
  }, [first, firstDate, pages, today]);

  async function extend(side: Side) {
    const start = side === "previous" ? first.previous : last.next;
    const signal = controller.current?.signal;
    if (!signal || requests.current.has(start)) return;
    requests.current.add(start);
    setError("");
    try {
      const page = await readRange(start, signal);
      if (!signal.aborted) setPages(current => side === "previous" ? [page, ...current] : [...current, page]);
    } catch {
      if (!signal.aborted) setError(side);
    } finally {
      requests.current.delete(start);
    }
  }
  function onScroll({ currentTarget: el }: React.UIEvent<HTMLDivElement>) {
    const delta = el.scrollLeft - lastLeft.current;
    lastLeft.current = el.scrollLeft;
    if (!delta) return;
    const side = delta < 0 ? "previous" : "next";
    const edge = delta < 0 ? first : last;
    const distance = delta < 0 ? el.scrollLeft : el.scrollWidth - el.clientWidth - el.scrollLeft;
    const width = edge.days.length * timelineDayWidth;
    const threshold = edge.days[0].date === initial.days[0].date ? (width - el.clientWidth) / 4 : width / 2;
    if (distance <= Math.max(1, threshold)) extend(side);
  }
  const columns = { gridTemplateColumns: `${timelineHourLabelWidth}px repeat(${days.length}, ${timelineDayWidth}px)` };
  return <>
    {error && <div role="alert">时间段加载失败 <button className="scale-btn" onClick={() => error === "refresh" ? setRetryCount(count => count + 1) : extend(error)}>重试</button></div>}
    <div className="timeline-scroll" ref={scroll} onScroll={onScroll}>
      <div className="timeline-header" style={columns}>
        <div className="timeline-head-side">北京时间</div>
        {days.map(d => <div key={d.date} className={d.date === today ? "timeline-day-head today" : "timeline-day-head"}>{d.date.slice(5).replace("-", "/")}</div>)}
      </div>
      <div className="timeline-grid" style={columns}>
        {Array.from({ length: 24 }, (_, h) => <HourRow key={h} hour={h} days={days} today={today} currentHour={hour} />)}
        <div className="timeline-event-layer" style={{ left: timelineHourLabelWidth, width: days.length * timelineDayWidth, height: 24 * timelineRowHeight }}>
          {days.map((group, index) => <TimelineDayColumn key={group.date} dayIndex={index} {...group} show={show} leave={leave} />)}
        </div>
      </div>
    </div>
  </>;
}
const HourRow = memo(function HourRow({ hour, days, today, currentHour }: { hour: number; days: { date: string }[]; today: string; currentHour: number }) {
  return <>
    <div className="timeline-hour">{String(hour).padStart(2, "0")}:00</div>
    {days.map(day => {
      const past = day.date < today || (day.date === today && hour < currentHour);
      return <div key={day.date} className={`timeline-cell ${past ? "past" : ""} ${day.date === today ? "today" : ""} ${day.date === today && hour === currentHour ? "current" : ""}`} />;
    })}
  </>;
});
