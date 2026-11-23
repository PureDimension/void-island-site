const accessRanks = { low: 0, medium: 1, high: 2, creator: 3 };
const hiddenFields = ["完全公开", "名称隐藏", "小类隐藏", "大类隐藏"];

function hiddenLevel(permission, mode) {
  return mode === "creator" ? 0 : Math.max(0, permission - (accessRanks[mode] ?? 0));
}

function displayRecord(record, mode, secretLabel) {
  const hidden = hiddenLevel(record.permission_level, mode);
  const prefix = { high: "最高权限", medium: "部分权限" }[mode] ?? "公开权限";
  return {
    ...record,
    displayMajor: hidden >= 3 ? secretLabel : record.major_category,
    displayMinor: hidden >= 3 ? "受限内容" : hidden === 2 ? "??" : record.minor_category,
    displayTaskName: hidden >= 3 ? secretLabel : hidden === 2 ? `${record.major_category} / ??` : hidden === 1 ? "??" : record.task_name,
    displayNote: hidden ? `${prefix}下隐藏${["", "名称", "小类", "大类"][hidden]}。` : record.note,
  };
}

export function sanitizeEventForMode(event, mode) {
  return displayRecord(event, mode, "秘密事务");
}

export function sanitizePlanForMode(plan, mode) {
  return displayRecord(plan, mode, "秘密计划");
}

export function getAccessLabel(mode) {
  return { creator: "管理员", high: "最高", medium: "部分权限" }[mode] ?? "公开权限";
}

export function getPermissionMatrix(mode) {
  return hiddenFields.map((description, permission) => ({
    level: `${permission} 级`,
    ...(mode === "creator" ? { description } : {}),
    access: mode === "creator" ? "完全公开，可编辑" : hiddenFields[hiddenLevel(permission, mode)],
  }));
}
