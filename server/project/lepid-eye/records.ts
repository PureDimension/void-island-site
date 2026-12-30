import type { PlanNode, Status } from "./types";
const EVENT_COLOR_FALLBACKS = {
  core: "rgb(235, 244, 255)",
  non_core: "rgb(166, 204, 245)",
  support: "rgb(189, 198, 214)"
};
const PLAN_COLOR_FALLBACKS = {
  primary: "rgb(168, 214, 255)",
  active: "rgb(194, 209, 235)",
  inactive: "rgb(160, 172, 198)",
  done: "rgb(225, 234, 244)",
  abandoned: "rgb(166, 172, 182)"
};
function normalizePlanNodes(nodes: PlanNode[] | undefined) {
  if (!Array.isArray(nodes)) return [];
  return nodes.map((node, index) => ({
    title: String(node?.title ?? "").trim(),
    node_date: String(node?.node_date ?? "").trim(),
    progress_value: Number(node?.progress_value ?? 0),
    status: normalizePlanStatus(node?.status),
    note: String(node?.note ?? "").trim(),
    sort_order: Number(node?.sort_order ?? index)
  })).filter(node => node.title && node.node_date).map((node, index) => ({
    ...node,
    progress_value: Number.isFinite(node.progress_value) ? Math.min(100, Math.max(0, Math.round(node.progress_value))) : 0,
    sort_order: index
  })).sort((left, right) => {
    const dateDiff = left.node_date.localeCompare(right.node_date);
    if (dateDiff !== 0) return dateDiff;
    return left.sort_order - right.sort_order;
  }).map((node, index) => ({
    ...node,
    sort_order: index
  }));
}
function normalizePlanStatus(status: unknown): Status {
  if (status === "primary" || status === "active" || status === "inactive" || status === "done" || status === "abandoned") {
    return status;
  }
  return "active";
}
function isPlanTerminalStatus(status: Status) {
  return status === "done" || status === "abandoned";
}
function getPlanTerminalDate(plan: { completed_at?: string | null }, latestNode: PlanNode | null) {
  if (!latestNode) return null;
  return isPlanTerminalStatus(normalizePlanStatus(latestNode.status)) ? latestNode.node_date ?? plan.completed_at ?? null : null;
}
function validatePlanNodes(nodes: PlanNode[]) {
  const doneNodes = nodes.filter(node => normalizePlanStatus(node.status) === "done");
  if (doneNodes.length > 1) {
    throw new Error("Plan can only contain one completed node");
  }
}
function getLatestPlanNode(nodes: PlanNode[]) {
  if (!Array.isArray(nodes) || !nodes.length) return null;
  return [...nodes].sort((left, right) => {
    const dateDiff = String(left.node_date).localeCompare(String(right.node_date));
    if (dateDiff !== 0) return dateDiff;
    return Number(left.sort_order ?? 0) - Number(right.sort_order ?? 0);
  }).at(-1) ?? null;
}
function getCurrentPlanSnapshot(plan: { completed_at?: string | null }, nodes: PlanNode[]) {
  const latestNode = getLatestPlanNode(nodes);
  if (!latestNode) {
    return {
      current_status: "active",
      current_progress: 0,
      completed_at: plan.completed_at ?? null
    };
  }
  return {
    current_status: normalizePlanStatus(latestNode.status),
    current_progress: Math.min(100, Math.max(0, Number(latestNode.progress_value ?? 0) || 0)),
    completed_at: getPlanTerminalDate(plan, latestNode)
  };
}
export {
  EVENT_COLOR_FALLBACKS,
  PLAN_COLOR_FALLBACKS,
  normalizePlanNodes,
  normalizePlanStatus,
  isPlanTerminalStatus,
  getPlanTerminalDate,
  validatePlanNodes,
  getLatestPlanNode,
  getCurrentPlanSnapshot
};
