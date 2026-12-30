import type { AccessLevel, EventRow, PlanRow } from "./types";
const accessRanks = { low: 0, medium: 1, high: 2, creator: 3 };
const hiddenFields = ["完全公开", "名称隐藏", "小类隐藏", "大类隐藏"];

const majorThreshold = (role: AccessLevel) => role === "creator" ? Number.MAX_SAFE_INTEGER : (accessRanks[role] ?? 0) + 3;

function hiddenLevel(permission: number, mode: AccessLevel) {
  return mode === "creator" ? 0 : Math.max(0, permission - (accessRanks[mode] ?? 0));
}

function displayRecord<T extends Pick<EventRow, "permission_level" | "major_category" | "minor_category" | "task_name" | "note">>(record: T, mode: AccessLevel, secretLabel: string) {
  const hidden = hiddenLevel(record.permission_level, mode);
  const prefix = ({ high: "最高权限", medium: "部分权限" } as Partial<Record<AccessLevel, string>>)[mode] ?? "公开权限";
  const { major_category, minor_category, task_name, note, ...publicFields } = record;
  return {
    ...(mode === "creator" ? record : publicFields),
    displayMajor: hidden >= 3 ? secretLabel : major_category,
    displayMinor: hidden >= 3 ? "受限内容" : hidden === 2 ? "??" : minor_category,
    displayTaskName: hidden >= 3 ? secretLabel : hidden === 2 ? `${major_category} / ??` : hidden === 1 ? "??" : task_name,
    displayNote: hidden ? `${prefix}下隐藏${["", "名称", "小类", "大类"][hidden]}。` : note,
  };
}

function sanitizeEventForMode(event: EventRow, mode: AccessLevel) {
  return displayRecord(event, mode, "秘密事务");
}

function sanitizePlanForMode(plan: PlanRow, mode: AccessLevel) {
  return displayRecord(plan, mode, "秘密计划");
}

function getPermissionMatrix(mode: AccessLevel) {
  return hiddenFields.map((description, permission) => ({
    level: `${permission} 级`,
    ...(mode === "creator" ? { description } : {}),
    access: mode === "creator" ? "完全公开，可编辑" : hiddenFields[hiddenLevel(permission, mode)],
  }));
}

export { majorThreshold, sanitizeEventForMode, sanitizePlanForMode, getPermissionMatrix };
