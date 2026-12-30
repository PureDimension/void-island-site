import type { components } from "../../../client/api/generated/schema";

type Schemas = components["schemas"];
export type Entity = Schemas["RecordWrite"]["entity"];
export type AccessLevel = Schemas["Overview"]["accessLevel"];
export type RecordPayload = Schemas["RecordPayload"];
export type PlanNode = Schemas["PlanNode"];
export type Status = Schemas["Status"];
export type RecordSummary = Schemas["RecordSummary"];
export type TimelineDay = Schemas["Timeline"]["days"][number];

type CommonRecord = Pick<RecordSummary, "id" | "major_category" | "minor_category" | "task_name"> & {
  permission_level: number;
  color: string | null;
  note: string | null;
};
export type EventRow = CommonRecord & {
  start_at: string;
  end_at: string;
  repeat_type: string;
  repeat_until: string | null;
  nature: string;
};
export type PlanRow = CommonRecord & {
  start_date: string;
  expected_due_date: string | null;
  completed_at: string | null;
};
export type Column = { name: string; notnull: number; type: string };
