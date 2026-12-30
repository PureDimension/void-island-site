export const timelineHourLabelWidth = 78;
export const timelineDayWidth = 88;
export const timelineRowHeight = 34;
export const planPastDays = 14;
export const planFutureDays = 14;
export const NEW_OPTION = "__new__";

export const planScales = [
  { value: "day", label: "日", width: 52 },
  { value: "week", label: "周", width: 78 },
  { value: "month", label: "月", width: 92 },
  { value: "year", label: "年", width: 110 },
];
export const statsRangeOptions = [
  { value: 1, label: "天" }, { value: 7, label: "周" },
  { value: 15, label: "半月" }, { value: 30, label: "月" },
];
export const optionsFrom = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
export const EVENT_REPEAT_OPTIONS = optionsFrom({ none: "不重复", daily: "每天", weekly: "每周", monthly: "每月" });
export const EVENT_NATURE_OPTIONS = optionsFrom({ support: "支持事务", non_core: "非核心事务", core: "核心事务" });
export const PLAN_STATUS_OPTIONS = optionsFrom({ primary: "主要推进", active: "活跃", inactive: "非活跃", done: "已完成", abandoned: "已废弃" });
export const PERMISSION_LEVEL_OPTIONS = ["完全公开", "名称隐藏", "小类隐藏", "大类隐藏"]
  .map((label, level) => ({ value: String(level), label: `${level} 级 / ${label}` }));
