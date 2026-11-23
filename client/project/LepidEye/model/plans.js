import { parseLocalDateTime, parseLocalDate } from "./dates";
import { rgbStringToHex } from "./colors";
export const ABANDONED_PLAN_COLOR = "rgb(166, 172, 182)";
export function createPlanNodeDraft(overrides = {}) {
  return {
    clientId: overrides.clientId ?? `node-${Math.random().toString(36).slice(2, 10)}`,
    id: overrides.id ?? null,
    title: overrides.title ?? "",
    nodeDate: overrides.nodeDate ?? "",
    progressValue: overrides.progressValue ?? "0",
    status: overrides.status ?? "active",
    note: overrides.note ?? ""
  };
}
export function normalizePlanNodeDrafts(nodes) {
  if (!Array.isArray(nodes)) return [];
  return nodes.map(node => createPlanNodeDraft({
    clientId: node.clientId,
    id: node.id ?? null,
    title: node.title ?? "",
    nodeDate: node.nodeDate ?? node.node_date ?? "",
    progressValue: String(node.progressValue ?? node.progress_value ?? "0"),
    status: node.status ?? "active",
    note: node.note ?? ""
  }));
}
export function mapPlanState(status) {
  if (status === "primary") return "primary";
  if (status === "active") return "active";
  if (status === "inactive") return "inactive";
  if (status === "abandoned") return "abandoned";
  return "done";
}
export function isPlanTerminalStatus(status) {
  return status === "done" || status === "abandoned";
}
export function clampProgress(value) {
  return Math.max(0, Math.min(100, Number(value) || 0));
}
export function repeatTypeLabel(repeatType) {
  if (repeatType === "daily") return "每天";
  if (repeatType === "weekly") return "每周";
  if (repeatType === "monthly") return "每月";
  return "不重复";
}
export function statusLabel(status) {
  if (status === "primary") return "主要推进";
  if (status === "active") return "活跃";
  if (status === "inactive") return "非活跃";
  if (status === "abandoned") return "已废弃";
  return "已完成";
}
export function buildRecentEventTaskPresets(events, majorCategory, minorCategory, nowTime) {
  if (!majorCategory || !minorCategory) return [];
  const windowMs = 14 * 24 * 60 * 60 * 1000;
  const byTaskName = new Map();
  events.forEach(event => {
    if (event.major_category !== majorCategory || event.minor_category !== minorCategory) return;
    const startTime = parseLocalDateTime(event.start_at).getTime();
    if (Math.abs(startTime - nowTime) > windowMs) return;
    const current = byTaskName.get(event.task_name);
    if (!current || startTime > current.startTime) {
      byTaskName.set(event.task_name, {
        taskName: event.task_name,
        startTime,
        repeatType: event.repeat_type,
        repeatUntil: event.repeat_until ?? "",
        nature: event.nature,
        permissionLevel: String(event.permission_level ?? 0),
        color: rgbStringToHex(event.color),
        note: event.note ?? ""
      });
    }
  });
  return [...byTaskName.values()].sort((left, right) => right.startTime - left.startTime);
}
export function buildPlanTrackSegments(plan, displayEndDate) {
  const sortedNodes = [...(plan.nodes ?? [])].map(node => ({
    ...node,
    nodeDate: parseLocalDate(node.node_date ?? node.nodeDate),
    progressValue: clampProgress(node.progress_value ?? node.progressValue ?? 0),
    status: node.status ?? "active"
  })).sort((left, right) => left.nodeDate.getTime() - right.nodeDate.getTime());
  const segmentStates = [];
  const initialStatus = sortedNodes[0]?.status ?? "active";
  const initialProgress = sortedNodes[0]?.progressValue ?? 0;
  segmentStates.push({
    startDate: parseLocalDate(plan.start_date),
    status: initialStatus,
    progress: initialProgress,
    note: plan.note ?? ""
  });
  sortedNodes.forEach(node => {
    segmentStates.push({
      startDate: node.nodeDate,
      status: node.status,
      progress: node.progressValue,
      note: node.note ?? ""
    });
  });
  const uniqueStates = segmentStates.reduce((accumulator, state) => {
    const lastState = accumulator[accumulator.length - 1];
    if (lastState && lastState.startDate.getTime() === state.startDate.getTime()) {
      accumulator[accumulator.length - 1] = state;
      return accumulator;
    }
    accumulator.push(state);
    return accumulator;
  }, []);
  return uniqueStates.map((state, index) => {
    const nextState = uniqueStates[index + 1];
    const hideBar = state.status === "abandoned";
    const endDate = hideBar ? state.startDate : nextState ? nextState.startDate : displayEndDate;
    if (hideBar) {
      return {
        ...state,
        endDate,
        hideBar
      };
    }
    if (endDate.getTime() <= state.startDate.getTime()) return null;
    return {
      ...state,
      endDate,
      hideBar
    };
  }).filter(Boolean);
}
export function getLatestPlanNode(nodes) {
  if (!Array.isArray(nodes) || !nodes.length) return null;
  return [...nodes].map((node, index) => ({
    ...node,
    nodeDate: node.nodeDate ?? node.node_date ?? "",
    sortOrder: Number(node.sortOrder ?? node.sort_order ?? index)
  })).sort((left, right) => {
    const dateDiff = String(left.nodeDate).localeCompare(String(right.nodeDate));
    if (dateDiff !== 0) return dateDiff;
    return left.sortOrder - right.sortOrder;
  }).at(-1) ?? null;
}
export function buildPlanSnapshot(plan, nodes) {
  const latestNode = getLatestPlanNode(nodes);
  const currentStatus = latestNode?.status ?? "active";
  const currentProgress = clampProgress(latestNode?.progressValue ?? latestNode?.progress_value ?? 0);
  const completedAt = isPlanTerminalStatus(currentStatus) ? plan.completed_at ?? latestNode?.nodeDate ?? latestNode?.node_date ?? null : null;
  return {
    latestNode,
    currentStatus,
    currentProgress,
    completedAt
  };
}
export function buildPlanSegmentFill(color, progress, status) {
  const clampedProgress = clampProgress(progress);
  if (status === "inactive" || status === "abandoned") return "transparent";
  const baseWhite = status === "active" ? "rgba(255, 255, 255, 0.34)" : "rgba(255, 255, 255, 0.88)";
  const tintStrength = status === "active" ? clampedProgress * 0.72 : clampedProgress;
  const whiteStrength = Math.max(0, 100 - tintStrength);
  return `color-mix(in srgb, ${color} ${tintStrength}%, ${baseWhite} ${whiteStrength}%)`;
}
