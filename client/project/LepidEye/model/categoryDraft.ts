import type { collectCategoryOptions } from "./selectors";
import { NEW_OPTION } from "./constants";

export function categoryDraft(catalog: ReturnType<typeof collectCategoryOptions>, major = catalog.majors[0] ?? "", minor?: string) {
  const minors = catalog.minorMap.get(major) ?? [];
  const selectedMinor = minor ?? minors[0] ?? "";
  const hasMajor = catalog.majors.includes(major);
  const hasMinor = minors.includes(selectedMinor);
  return {
    majorSelect: hasMajor ? major : NEW_OPTION,
    majorInput: hasMajor ? "" : major,
    minorSelect: hasMinor ? selectedMinor : NEW_OPTION,
    minorInput: hasMinor ? "" : selectedMinor,
  };
}

export function fieldValue(selected: string, input: string) {
  return selected === NEW_OPTION ? input.trim() : selected;
}
