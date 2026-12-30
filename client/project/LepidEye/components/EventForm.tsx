import type { DraftFields, presetOptions } from "../model/recordDraft";
import { Field } from "./RecordFields";
import { NEW_OPTION, EVENT_REPEAT_OPTIONS, EVENT_NATURE_OPTIONS } from "../model/constants";

export default function EventForm({ draft, update, presets }: DraftFields & { presets: ReturnType<typeof presetOptions> }) {
  const props = { draft, update };
  function selectTask(taskNameSelect: string) {
    const preset = presets.find(item => item.taskName === taskNameSelect);
    update({ ...preset?.fields, ...(preset?.fields.repeatType === "none" && { repeatUntil: "" }), taskNameSelect, taskNameInput: "" });
  }
  return <>
    <Field {...props} name="taskNameSelect" label="事务名称" wide onValue={selectTask}
      options={[...presets.map(item => item.taskName), { value: NEW_OPTION, label: "新增事务名称" }]} />
    {draft.taskNameSelect === NEW_OPTION &&
      <Field {...props} name="taskNameInput" label="新事务名称" wide placeholder="写一个清晰的事务名称" />}
    <Field {...props} name="startAt" label="开始时间" type="datetime-local" />
    <Field {...props} name="durationMinutes" label="持续时间（分钟）" inputMode="numeric" />
    <Field {...props} name="repeatType" label="重复方式" options={EVENT_REPEAT_OPTIONS}
      onValue={repeatType => update({ repeatType, repeatUntil: repeatType === "none" ? "" : draft.repeatUntil })} />
    <Field {...props} name="nature" label="事务性质" options={EVENT_NATURE_OPTIONS} />
    {draft.repeatType !== "none" && <Field {...props} name="repeatUntil" label="重复截止" type="date" />}
  </>;
}
