import type { Entity, PlanNode, RecordSummary } from "./types";
import { db } from "./database";
import { tables, planSource, status, pageSize } from "./queries";
import { recordGroups } from "./editorGroups";
import { day, clockText, beijingTime } from "./occurrences";
import { getCurrentPlanSnapshot } from "./records";

function editorForm(entity: Entity, id: number | null) {
  const table = tables[entity];
  const catalog = db.prepare(`SELECT DISTINCT major_category, minor_category FROM ${table}`).all();
  const record = id ? db.prepare<[number], RecordSummary & { nodes?: PlanNode[]; completed_at?: string | null }>(`SELECT * FROM ${table} WHERE id = ?`).get(id) : null;
  if (id && !record) return null;
  if (record && entity === "plan") {
    record.nodes = db.prepare<[number | null], PlanNode>("SELECT * FROM lepid_eye_plan_nodes WHERE plan_id = ? ORDER BY node_date, sort_order, id").all(id);
    Object.assign(record, getCurrentPlanSnapshot(record, record.nodes));
  }
  const hour = Math.floor(beijingTime() / 3600000) * 3600000;
  const presets = entity === "event" ? db.prepare(`SELECT major_category, minor_category, task_name,
    nature, repeat_type, repeat_until, permission_level, color, note FROM (
      SELECT *, row_number() OVER (PARTITION BY major_category, minor_category, task_name ORDER BY start_at DESC, id DESC) AS rank
      FROM lepid_eye_events WHERE datetime(start_at) BETWEEN ? AND ?) WHERE rank = 1 ORDER BY start_at DESC`)
    .all(clockText(hour - 14 * day), clockText(hour + 14 * day)) : [];
  return { record, catalog, presets };
}

function editorPicker(entity: Entity, params: URLSearchParams, page: number) {
  const plan = entity === "plan";
  const conditions: string[] = [], values: string[] = [];
  const columns: Record<string, string> = { major: "major_category", permission: "permission_level",
    ...(plan ? { status } : { nature: "nature", repeat: "repeat_type" }) };
  const date = plan ? "p.start_date" : "substr(start_at, 1, 10)";
  for (const [name, value] of params) {
    if (!value) continue;
    if (Object.hasOwn(columns, name)) conditions.push(columns[name] + " = ?");
    else if (name === "after" || name === "before") conditions.push(date + (name === "after" ? " >= ?" : " <= ?"));
    else if (name === "keyword") conditions.push(`instr(lower(task_name || ' ' || major_category || ' ' || minor_category || ' ' || coalesce(${plan ? "p.note" : "note"}, '')), lower(?)) > 0`);
    else continue;
    values.push(name === "keyword" ? value.trim() : value);
  }
  const select = plan ? `p.id, p.start_date, ${status} AS current_status` : "id, start_at, end_at, nature, repeat_type";
  const rows = db.prepare<unknown[], RecordSummary>(`SELECT ${select}, major_category, minor_category, task_name
    ${plan ? planSource : "FROM lepid_eye_events"} ${conditions.length ? "WHERE " + conditions.join(" AND ") : ""}`).all(...values);
  const expanded = new Set(params.getAll("expand"));
  const groups = recordGroups(rows, plan, params.get("sort") || "nearest", Math.floor(beijingTime() / 3600000) * 3600000);
  let seen = 0;
  const start = (page - 1) * pageSize;
  const items = groups.map(([label, records]) => {
    const visible = plan && !expanded.has(label) ? records.filter(r => ["active", "primary"].includes(r.current_status!)) : records;
    const part = visible.slice(Math.max(0, start - seen), Math.max(0, start + pageSize - seen));
    seen += visible.length;
    return { label, count: visible.length, records: part };
  });
  const majors = db.prepare(`SELECT DISTINCT major_category FROM ${tables[entity]} ORDER BY major_category`).pluck().all();
  return { groups: items, majors, hasMore: seen > start + pageSize };
}

export { editorForm, editorPicker };
