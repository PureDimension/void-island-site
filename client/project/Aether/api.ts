import type { operations } from "@/client/api/generated/schema";
import { requestJson } from "@/client/api/http";

type GetManual = operations["getAetherManual"];
export type ManualId = GetManual["parameters"]["path"]["manual"];

export function getManual(id: ManualId, signal?: AbortSignal): Promise<GetManual["responses"][200]["content"]["application/json"]> {
  return requestJson(`/api/v1/projects/aether/manuals/${id}`, signal);
}
