import { getSelectorKindOptions, getEventGroupingLabel } from "../model/selectors";
import { useMemo, useState } from "react";
export function useRecordSelector({
  activeDialog,
  editableEvents,
  editablePlans,
  beijingNow
}) {
  const [selectorSort, setSelectorSort] = useState("nearest");
  const [selectorAddKind, setSelectorAddKind] = useState("keyword");
  const [selectorFilters, setSelectorFilters] = useState([]);
  const [selectorOpenGroups, setSelectorOpenGroups] = useState({});
  const [selectorShowInactiveGroups, setSelectorShowInactiveGroups] = useState({});
  const currentSelectorEntity = activeDialog?.startsWith("plan") ? "plan" : "event";
  const selectorKindOptions = useMemo(() => getSelectorKindOptions(currentSelectorEntity), [currentSelectorEntity]);
  const selectorRecords = useMemo(() => {
    const nowTime = new Date(beijingNow.year, beijingNow.month - 1, beijingNow.day, beijingNow.hour, 0, 0, 0).getTime();
    const source = currentSelectorEntity === "plan" ? editablePlans : editableEvents;
    const filtered = source.filter(record => selectorFilters.every(filter => {
      if (filter.kind === "keyword") {
        const keyword = filter.value.trim().toLowerCase();
        if (!keyword) return true;
        const haystack = [record.task_name, record.major_category, record.minor_category, record.note ?? ""].join(" ").toLowerCase();
        return haystack.includes(keyword);
      }
      if (filter.kind === "major") {
        return !filter.value || record.major_category === filter.value;
      }
      if (filter.kind === "permission") {
        return String(record.permission_level ?? 0) === String(filter.value);
      }
      if (filter.kind === "date_after") {
        if (!filter.value) return true;
        const reference = currentSelectorEntity === "plan" ? record.start_date : record.start_at.slice(0, 10);
        return reference >= filter.value;
      }
      if (filter.kind === "date_before") {
        if (!filter.value) return true;
        const reference = currentSelectorEntity === "plan" ? record.start_date : record.start_at.slice(0, 10);
        return reference <= filter.value;
      }
      if (currentSelectorEntity === "plan" && filter.kind === "status") {
        return record.currentStatus === filter.value;
      }
      if (currentSelectorEntity === "event" && filter.kind === "nature") {
        return record.nature === filter.value;
      }
      if (currentSelectorEntity === "event" && filter.kind === "repeat") {
        return record.repeat_type === filter.value;
      }
      return true;
    }));
    const sorted = [...filtered].sort((left, right) => {
      if (currentSelectorEntity === "plan") {
        const majorDiff = left.major_category.localeCompare(right.major_category, "zh-Hans-CN");
        if (majorDiff !== 0) return majorDiff;
        const minorDiff = left.minor_category.localeCompare(right.minor_category, "zh-Hans-CN");
        if (minorDiff !== 0) return minorDiff;
        return left.task_name.localeCompare(right.task_name, "zh-Hans-CN");
      }
      if (selectorSort === "nearest") {
        return Math.abs(left.anchorTime - nowTime) - Math.abs(right.anchorTime - nowTime);
      }
      if (selectorSort === "latest") {
        return right.anchorTime - left.anchorTime;
      }
      if (selectorSort === "earliest") {
        return left.anchorTime - right.anchorTime;
      }
      return left.task_name.localeCompare(right.task_name, "zh-Hans-CN");
    });
    return sorted;
  }, [beijingNow.day, beijingNow.hour, beijingNow.month, beijingNow.year, editableEvents, editablePlans, currentSelectorEntity, selectorFilters, selectorSort]);
  const selectorGroups = useMemo(() => {
    const now = new Date(beijingNow.year, beijingNow.month - 1, beijingNow.day, beijingNow.hour, 0, 0, 0);
    if (currentSelectorEntity === "event") {
      const orderedLabels = ["近1天内", "近3天内", "近7天内", "近30天内", "重复性事务", "其他"];
      const groups = new Map(orderedLabels.map(label => [label, []]));
      selectorRecords.forEach(record => {
        groups.get(getEventGroupingLabel(record, now))?.push(record);
      });
      return orderedLabels.map(label => ({
        label,
        items: groups.get(label) ?? []
      }));
    }
    const groups = new Map();
    selectorRecords.forEach(record => {
      if (!groups.has(record.major_category)) {
        groups.set(record.major_category, []);
      }
      groups.get(record.major_category).push(record);
    });
    return [...groups.entries()].map(([label, items]) => ({
      label,
      items
    }));
  }, [beijingNow.day, beijingNow.hour, beijingNow.month, beijingNow.year, currentSelectorEntity, selectorRecords]);
  return {
    selectorSort,
    setSelectorSort,
    selectorAddKind,
    setSelectorAddKind,
    selectorFilters,
    setSelectorFilters,
    selectorOpenGroups,
    setSelectorOpenGroups,
    selectorShowInactiveGroups,
    setSelectorShowInactiveGroups,
    currentSelectorEntity,
    selectorKindOptions,
    selectorGroups
  };
}
