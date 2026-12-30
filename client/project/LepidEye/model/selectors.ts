import type { components } from "@/client/api/generated/schema";
import { optionsFrom, PLAN_STATUS_OPTIONS, EVENT_NATURE_OPTIONS, EVENT_REPEAT_OPTIONS, PERMISSION_LEVEL_OPTIONS } from "./constants";

export function collectCategoryOptions(records: components["schemas"]["Editor"]["catalog"]) {
  const categories = new Map<string, Set<string>>();
  for (const { major_category: major, minor_category: minor } of records) {
    if (!categories.has(major)) categories.set(major, new Set());
    categories.get(major)!.add(minor);
  }
  const sorted = (names: Iterable<string>) => [...names].sort((a, b) => a.localeCompare(b, "zh-Hans-CN"));
  return { majors: sorted(categories.keys()), minorMap: new Map([...categories].map(([name, minors]) => [name, sorted(minors)])) };
}
export function selectorKinds(plan: boolean) {
  return optionsFrom({ keyword: "关键词", major: "大类", ...(plan ? { status: "状态" } : { nature: "事务性质", repeat: "重复方式" }),
    permission: "权限等级", after: plan ? "起始晚于" : "开始晚于", before: plan ? "起始早于" : "开始早于" });
}
export function filterOptions(kind: string, majors: string[]): (string | { value: string; label: string })[] | undefined {
  return { major: majors, status: PLAN_STATUS_OPTIONS, nature: EVENT_NATURE_OPTIONS, repeat: EVENT_REPEAT_OPTIONS, permission: PERMISSION_LEVEL_OPTIONS }[kind as "major" | "status" | "nature" | "repeat" | "permission"];
}
