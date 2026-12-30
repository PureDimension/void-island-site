import type { AccessLevel, Entity, EventRow, PlanNode, PlanRow, Status } from "./types";
import { db } from "./database";
import { sanitizeEventForMode, sanitizePlanForMode, majorThreshold } from "./visibility";
import { day, clockText, dateKey, wallTime, beijingTime, timelineDays } from "./occurrences";
import { pieForRange } from "./statistics";

type TrackNode = Pick<PlanNode, "node_date" | "status" | "progress_value">;

const pageSize = 20;
const timelineSize = 21;
const statuses = ["primary", "active", "inactive", "abandoned", "done"];
const tables = { event: "lepid_eye_events", plan: "lepid_eye_plans" };
const labels = { event: "秘密事务", plan: "秘密计划" };
const visibleMajor = "CASE WHEN permission_level >= ? THEN ? ELSE major_category END";
const planSource = `FROM lepid_eye_plans p LEFT JOIN lepid_eye_plan_nodes n ON n.id = (
  SELECT id FROM lepid_eye_plan_nodes WHERE plan_id = p.id
  ORDER BY node_date DESC, sort_order DESC, id DESC LIMIT 1)`;
const status = "coalesce(n.status, 'active')";
const completed = "CASE WHEN n.status IN ('done','abandoned') THEN n.node_date WHEN n.id IS NULL THEN p.completed_at END";

function categories(entity: Entity, role: AccessLevel) {
  return db.prepare<unknown[], string>(`SELECT DISTINCT ${visibleMajor} AS name FROM ${tables[entity]} ORDER BY name`)
    .pluck().all(majorThreshold(role), labels[entity]);
}
function rangeEvents(role: AccessLevel, from: number, to: number, category?: string | null) {
  const filter = category ? `AND ${visibleMajor} = ?` : "";
  return db.prepare<unknown[], EventRow>(`SELECT * FROM lepid_eye_events WHERE datetime(start_at) < ?
    AND (datetime(end_at) > ? OR (repeat_type != 'none' AND (repeat_until IS NULL OR repeat_until = ''
      OR julianday(repeat_until, '+1 day') + julianday(end_at) - julianday(start_at) > julianday(?))))
    ${filter} ORDER BY start_at, id`).all(clockText(to), clockText(from), clockText(from),
      ...(category ? [majorThreshold(role), labels.event, category] : []))
    .map(row => sanitizeEventForMode(row, role));
}
function timeline(role: AccessLevel, start: string | null, category: string | null) {
  const first = start ?? dateKey(beijingTime() - Math.floor(timelineSize / 2) * day);
  const from = wallTime(first + "T00:00:00");
  return { days: timelineDays(rangeEvents(role, from, from + timelineSize * day, category), from, timelineSize),
    previous: dateKey(from - timelineSize * day), next: dateKey(from + timelineSize * day) };
}
function trackSegments(plan: PlanRow, nodes: TrackNode[], end: string) {
  const states = new Map([[plan.start_date, nodes[0]]]);
  for (const node of nodes) states.set(node.node_date, node);
  const dates = [...states.keys()];
  return dates.flatMap((start, i) => {
    const node = states.get(start), stop = dates[i + 1] ?? end;
    return node?.status === "abandoned" || stop <= start ? [] : [{
      start, end: stop, first: i === 0, status: node?.status ?? "active", progress: node?.progress_value ?? 0,
    }];
  });
}
function plans(role: AccessLevel, category: string | null, selected: string[], page: number, today = dateKey(beijingTime())) {
  const filter = category ? `AND ${visibleMajor} = ?` : "";
  const rows = db.prepare<unknown[], PlanRow & { currentStatus: Status; completedAt: string | null; current_progress: number }>(`SELECT p.*, ${status} AS currentStatus, ${completed} AS completedAt,
    coalesce(n.progress_value, 0) AS current_progress ${planSource}
    WHERE ${status} IN (${selected.map(() => "?")}) ${filter}
    ORDER BY CASE ${status} ${statuses.map((s, i) => `WHEN '${s}' THEN ${i}`).join(" ")} END, p.start_date, p.id
    LIMIT ? OFFSET ?`).all(...selected, ...(category ? [majorThreshold(role), labels.plan, category] : []), pageSize + 1, (page - 1) * pageSize);
  const more = rows.length > pageSize;
  if (more) rows.pop();
  const byPlan = new Map<number, TrackNode[]>(rows.map(p => [p.id, []]));
  if (rows.length) {
    const nodes = db.prepare<unknown[], TrackNode & { plan_id: number }>(`SELECT plan_id, node_date, status, progress_value FROM lepid_eye_plan_nodes
      WHERE plan_id IN (${rows.map(() => "?")}) ORDER BY plan_id, node_date, sort_order, id`).all(...byPlan.keys());
    for (const node of nodes) byPlan.get(node.plan_id)!.push(node);
  }
  return { items: rows.map(row => {
    const { displayMajor, displayMinor, displayTaskName, displayNote } = sanitizePlanForMode(row, role);
    const { id, currentStatus, current_progress, completedAt, start_date, expected_due_date, color } = row;
    return { id, currentStatus, progress: current_progress, completedAt, startDate: start_date, expectedDueDate: expected_due_date, color,
      displayMajor, displayMinor, displayTaskName, displayNote, segments: trackSegments(row, byPlan.get(id)!, ["done", "abandoned"].includes(currentStatus) ? completedAt ?? expected_due_date ?? start_date : today) };
  }), hasMore: more };
}
function statistics(role: AccessLevel, days: number, now = beijingTime()) {
  const from = now - days * day;
  const planStats = db.prepare<[{ from: string; to: string }], { started: number; completed: number; remaining: number }>(`SELECT
    count(*) FILTER (WHERE datetime(p.start_date) BETWEEN @from AND @to) AS started,
    count(*) FILTER (WHERE datetime(${completed}) BETWEEN @from AND @to) AS completed,
    count(*) FILTER (WHERE datetime(p.start_date) <= @to AND ${status} NOT IN ('done','abandoned')) AS remaining
    ${planSource}`).get({ from: clockText(from), to: clockText(now) });
  return { pieSegments: pieForRange(rangeEvents(role, from, now), days, now), planStats };
}

export { categories, timeline, plans, statistics, trackSegments, tables, statuses, planSource, status, pageSize };
