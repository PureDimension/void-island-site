import type { components } from "../../../api/generated/schema";
type PlanNode = components["schemas"]["PlanNode"];
import { PLAN_STATUS_OPTIONS } from "./constants";
export const ABANDONED_PLAN_COLOR = "rgb(166, 172, 182)";
export function createPlanNodeDraft(node: Partial<PlanNode & { clientId: string; nodeDate: string; progressValue: string | number }> = {}) {
  return { clientId: node.clientId ?? `node-${Math.random().toString(36).slice(2)}`,
    title: node.title ?? "", nodeDate: node.nodeDate ?? node.node_date ?? "",
    progressValue: String(node.progressValue ?? node.progress_value ?? 0),
    status: node.status ?? "active", note: node.note ?? "" };
}
export const isPlanTerminalStatus = (status?: PlanNode["status"]) => status === "done" || status === "abandoned";
export const statusLabel = (status?: PlanNode["status"]) => PLAN_STATUS_OPTIONS.find(o => o.value === status)?.label ?? "已完成";
const clampProgress = (value: number) => Math.max(0, Math.min(100, Number(value) || 0));

export function buildPlanSegmentFill(color: string | null, progress: number, status: PlanNode["status"]) {
  const clampedProgress = clampProgress(progress);
  if (status === "inactive" || status === "abandoned") return "transparent";
  const baseWhite = status === "active" ? "rgba(255, 255, 255, 0.34)" : "rgba(255, 255, 255, 0.88)";
  const tintStrength = status === "active" ? clampedProgress * 0.72 : clampedProgress;
  const whiteStrength = Math.max(0, 100 - tintStrength);
  return `color-mix(in srgb, ${color} ${tintStrength}%, ${baseWhite} ${whiteStrength}%)`;
}
