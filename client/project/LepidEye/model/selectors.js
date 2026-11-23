import { parseLocalDateTime, parseLocalDate } from "./dates";
import { PLAN_STATUS_OPTIONS, EVENT_NATURE_OPTIONS, EVENT_REPEAT_OPTIONS, PERMISSION_LEVEL_OPTIONS } from "./constants";
export function getEventAnchorTime(event) {
  const start = parseLocalDateTime(event.start_at).getTime();
  const end = parseLocalDateTime(event.end_at).getTime();
  return start + (end - start) / 2;
}
export function getPlanAnchorTime(plan) {
  const reference = plan.completed_at ?? plan.expected_due_date ?? plan.start_date;
  return parseLocalDate(reference).getTime();
}
export function getSelectorKindOptions(entity) {
  if (entity === "plan") {
    return [{
      value: "keyword",
      label: "关键词"
    }, {
      value: "major",
      label: "大类"
    }, {
      value: "status",
      label: "状态"
    }, {
      value: "permission",
      label: "权限等级"
    }, {
      value: "date_after",
      label: "起始晚于"
    }, {
      value: "date_before",
      label: "起始早于"
    }];
  }
  return [{
    value: "keyword",
    label: "关键词"
  }, {
    value: "major",
    label: "大类"
  }, {
    value: "nature",
    label: "事务性质"
  }, {
    value: "repeat",
    label: "重复方式"
  }, {
    value: "permission",
    label: "权限等级"
  }, {
    value: "date_after",
    label: "开始晚于"
  }, {
    value: "date_before",
    label: "开始早于"
  }];
}
export function createSelectorFilter(entity, kind, majors) {
  if (kind === "major") {
    return {
      id: `${entity}-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind,
      value: majors[0] ?? ""
    };
  }
  if (kind === "status") {
    return {
      id: `${entity}-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind,
      value: PLAN_STATUS_OPTIONS[0].value
    };
  }
  if (kind === "nature") {
    return {
      id: `${entity}-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind,
      value: EVENT_NATURE_OPTIONS[0].value
    };
  }
  if (kind === "repeat") {
    return {
      id: `${entity}-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind,
      value: EVENT_REPEAT_OPTIONS[0].value
    };
  }
  if (kind === "permission") {
    return {
      id: `${entity}-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      kind,
      value: PERMISSION_LEVEL_OPTIONS[0].value
    };
  }
  return {
    id: `${entity}-${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    kind,
    value: ""
  };
}
export function getEventGroupingLabel(event, now) {
  if (event.repeat_type !== "none") return "重复性事务";
  const start = parseLocalDateTime(event.start_at).getTime();
  const diffDays = Math.abs(start - now.getTime()) / 86400000;
  if (diffDays <= 1) return "近1天内";
  if (diffDays <= 3) return "近3天内";
  if (diffDays <= 7) return "近7天内";
  if (diffDays <= 30) return "近30天内";
  return "其他";
}
export function collectCategoryOptions(items) {
  const majorMap = new Map();
  items.forEach(item => {
    const major = item.major_category;
    const minor = item.minor_category;
    if (!majorMap.has(major)) {
      majorMap.set(major, new Set());
    }
    majorMap.get(major).add(minor);
  });
  return {
    majors: [...majorMap.keys()].sort((a, b) => a.localeCompare(b, "zh-Hans-CN")),
    minorMap: new Map([...majorMap.entries()].map(([major, minors]) => [major, [...minors].sort((a, b) => a.localeCompare(b, "zh-Hans-CN"))]))
  };
}
