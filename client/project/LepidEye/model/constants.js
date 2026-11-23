export const timelinePastDays = 10;
export const timelineFutureDays = 14;
export const timelineHourLabelWidth = 78;
export const timelineDayWidth = 88;
export const timelineRowHeight = 34;
export const planPastDays = 14;
export const planFutureDays = 14;
export const planScaleMap = {
  day: {
    label: "日",
    width: 52
  },
  week: {
    label: "周",
    width: 78
  },
  month: {
    label: "月",
    width: 92
  },
  year: {
    label: "年",
    width: 110
  }
};
export const statsRangeOptions = [{
  value: 1,
  label: "天"
}, {
  value: 7,
  label: "周"
}, {
  value: 15,
  label: "半月"
}, {
  value: 30,
  label: "月"
}];
export const NEW_OPTION = "__new__";
export const EVENT_REPEAT_OPTIONS = [{
  value: "none",
  label: "不重复"
}, {
  value: "daily",
  label: "每天"
}, {
  value: "weekly",
  label: "每周"
}, {
  value: "monthly",
  label: "每月"
}];
export const EVENT_NATURE_OPTIONS = [{
  value: "support",
  label: "支持事务"
}, {
  value: "non_core",
  label: "非核心事务"
}, {
  value: "core",
  label: "核心事务"
}];
export const PLAN_STATUS_OPTIONS = [{
  value: "primary",
  label: "主要推进"
}, {
  value: "active",
  label: "活跃"
}, {
  value: "inactive",
  label: "非活跃"
}, {
  value: "done",
  label: "已完成"
}, {
  value: "abandoned",
  label: "已废弃"
}];
export const PERMISSION_LEVEL_OPTIONS = [{
  value: "0",
  label: "0 级 / 完全公开"
}, {
  value: "1",
  label: "1 级 / 名称隐藏"
}, {
  value: "2",
  label: "2 级 / 小类隐藏"
}, {
  value: "3",
  label: "3 级 / 大类隐藏"
}];
