import type { components } from "@/client/api/generated/schema";
import type { collectCategoryOptions } from "./selectors";
import { categoryDraft, fieldValue } from "./categoryDraft";
import { NEW_OPTION, PLAN_STATUS_OPTIONS } from "./constants";
import { formatDateField, formatDateTimeField, parseLocalDateTime, getDurationMinutes, buildEndAtFromDuration } from "./dates";
import { createPlanNodeDraft } from "./plans";
import { hexToRgbString, rgbStringToHex } from "./colors";

type Schemas = components["schemas"];
type EditorRecord = NonNullable<Schemas["Editor"]["record"]>;
type Preset = Schemas["Editor"]["presets"][number];
type Catalog = ReturnType<typeof collectCategoryOptions>;
export type NodeDraft = ReturnType<typeof createPlanNodeDraft>;
export type RecordDraft = ReturnType<typeof categoryDraft> & ReturnType<typeof details> & Partial<
  ReturnType<typeof eventSettings> & {
    taskName: string; startDate: string; expectedDueDate: string; nodes: NodeDraft[];
    taskNameSelect: string; taskNameInput: string; startAt: string; durationMinutes: string;
  }
>;
export type DraftFields = { draft: RecordDraft; update: (patch: Partial<RecordDraft>) => void };

function details(record: EditorRecord | Preset | null) {
  return { permissionLevel: String(record?.permission_level ?? 0), color: rgbStringToHex(record?.color), note: record?.note ?? "" };
}
function eventSettings(record: EditorRecord | Preset | null) {
  return { ...details(record), nature: record?.nature ?? "non_core", repeatType: record?.repeat_type ?? "none",
    repeatUntil: record?.repeat_until ?? "" };
}
export function presetOptions(presets: Preset[], major: string, minor: string) {
  return presets.filter(row => row.major_category === major && row.minor_category === minor)
    .map(row => ({ taskName: row.task_name, fields: eventSettings(row) }));
}

export function createRecordDraft(entity: Schemas["RecordWrite"]["entity"], record: EditorRecord | null, catalog: Catalog, presets: Preset[]): RecordDraft {
  const categories = categoryDraft(catalog, record?.major_category, record?.minor_category);
  const now = new Date();
  if (entity === "plan") {
    const startDate = record?.start_date ?? formatDateField(now);
    const nodes = record?.nodes?.length ? record.nodes : [{ node_date: startDate, status: record?.current_status, progress_value: record?.current_progress }];
    return { ...categories, ...details(record), taskName: record?.task_name ?? "", startDate,
      expectedDueDate: record?.expected_due_date ?? "", nodes: nodes.map(createPlanNodeDraft) };
  }
  now.setHours(Math.max(8, now.getHours()), 0, 0, 0);
  const hasPreset = record && presetOptions(presets, record.major_category, record.minor_category).some(p => p.taskName === record.task_name);
  return { ...categories, ...eventSettings(record), taskNameSelect: hasPreset ? record.task_name : NEW_OPTION,
    taskNameInput: hasPreset ? "" : record?.task_name ?? "", startAt: formatDateTimeField(record ? parseLocalDateTime(record.start_at!) : now),
    durationMinutes: record ? String(getDurationMinutes(record.start_at!, record.end_at!)) : "60" };
}

function serializeNodes(nodes: NodeDraft[], startDate: string) {
  if (!nodes.length) throw new Error("每个计划至少需要一个节点。");
  if (!nodes.some(n => n.nodeDate === startDate) || nodes.some(n => n.nodeDate < startDate)) throw new Error("第一个节点必须与计划起始日期保持同日。");
  if (nodes.filter(n => n.status === "done").length > 1) throw new Error("计划节点中最多只能存在一个已完成节点。");
  return nodes.map((n, sort_order) => {
    const progress = Number(n.progressValue);
    if (!n.title.trim()) throw new Error("每个计划节点都需要填写节点名称。");
    if (!n.nodeDate) throw new Error("每个计划节点都需要填写节点日期。");
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) throw new Error("计划节点的进度值需要是 0 到 100 之间的数字。");
    if (!PLAN_STATUS_OPTIONS.some(s => s.value === n.status)) throw new Error("计划节点的状态设置无效。");
    return { title: n.title.trim(), node_date: n.nodeDate, status: n.status, progress_value: progress, note: n.note.trim(), sort_order };
  });
}
export function recordPayload(entity: Schemas["RecordWrite"]["entity"], draft: RecordDraft): Schemas["RecordPayload"] {
  const isPlan = entity === "plan";
  const major = fieldValue(draft.majorSelect, draft.majorInput);
  const minor = fieldValue(draft.minorSelect, draft.minorInput);
  const name = isPlan ? draft.taskName!.trim() : fieldValue(draft.taskNameSelect!, draft.taskNameInput!);
  if (!major || !minor || !name) throw new Error(`请先完整填写大类、小类与${isPlan ? "计划" : "事务"}名称。`);
  const common = { major_category: major, minor_category: minor, task_name: name, permission_level: Number(draft.permissionLevel),
    color: hexToRgbString(draft.color), note: draft.note.trim() };
  if (isPlan) {
    if (!draft.startDate) throw new Error("请填写计划起始日期。");
    return { ...common, start_date: draft.startDate, expected_due_date: draft.expectedDueDate || null, nodes: serializeNodes(draft.nodes!, draft.startDate) };
  }
  if (!draft.startAt || !draft.durationMinutes) throw new Error("请填写事务的开始时间与持续时间。");
  const end = buildEndAtFromDuration(draft.startAt, draft.durationMinutes);
  if (!end) throw new Error("持续时间需要是大于 0 的分钟数。");
  if (draft.repeatType !== "none" && !draft.repeatUntil) throw new Error("周期性事务需要填写重复截止日期。");
  return { ...common, start_at: draft.startAt.replace("T", " ") + ":00", end_at: end.replace("T", " ") + ":00",
    nature: draft.nature, repeat_type: draft.repeatType, repeat_until: draft.repeatType === "none" ? null : draft.repeatUntil };
}
