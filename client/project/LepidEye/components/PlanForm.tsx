import type { DraftFields } from "../model/recordDraft";
import { Field } from "./RecordFields";
import { createPlanNodeDraft } from "../model/plans";

export default function PlanForm({ draft, update }: DraftFields) {
  function changeStart(startDate: string) {
    const [first = createPlanNodeDraft(), ...rest] = draft.nodes!;
    update({ startDate, nodes: [{ ...first, nodeDate: startDate }, ...rest] });
  }
  const props = { draft, update };
  return <>
    <Field {...props} name="taskName" label="计划名称" wide placeholder="写一个清晰的计划名称" />
    <Field {...props} name="startDate" label="起始日期" type="date" onValue={changeStart} />
    <Field {...props} name="expectedDueDate" label="期望截止" type="date" />
  </>;
}
