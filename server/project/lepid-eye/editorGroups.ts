import type { RecordSummary } from "./types";
import { wallTime } from "./occurrences";

const dayLimits = [1, 3, 7, 30];
function eventGroup(event: RecordSummary, hour: number) {
  if (event.repeat_type !== "none") return "重复性事务";
  const days = Math.abs(wallTime(event.start_at!) - hour) / 86400000;
  const limit = dayLimits.find(n => days <= n);
  return limit ? `近${limit}天内` : "其他";
}
function recordGroups(selected: RecordSummary[], plan: boolean, sort: string, hour: number) {
  const groups = new Map<string, RecordSummary[]>(plan ? [] : [...dayLimits.map(n => `近${n}天内`), "重复性事务", "其他"].map(label => [label, []]));
  if (!plan && sort !== "name") {
    const weights = new Map(selected.map(r => {
      const midpoint = (wallTime(r.start_at!) + wallTime(r.end_at!)) / 2;
      return [r, sort === "nearest" ? Math.abs(midpoint - hour) : sort === "latest" ? -midpoint : midpoint];
    }));
    selected.sort((a, b) => weights.get(a)! - weights.get(b)!);
  } else {
    const fields: ("major_category" | "minor_category" | "task_name")[] = plan ? ["major_category", "minor_category", "task_name"] : ["task_name"];
    selected.sort((a, b) => {
      for (const field of fields) {
        const order = a[field].localeCompare(b[field], "zh-Hans-CN");
        if (order) return order;
      }
      return 0;
    });
  }
  for (const record of selected) {
    const label = plan ? record.major_category : eventGroup(record, hour);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label)!.push(record);
  }
  return [...groups];
}

export { recordGroups };
