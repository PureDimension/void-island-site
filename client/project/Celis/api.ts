import type { components } from "../../api/generated/schema";
import { requestJson } from "../../api/http";

export function getOverview(signal?: AbortSignal): Promise<components["schemas"]["CelisOverview"]> {
  return requestJson("/api/v1/projects/celis/overview", signal);
}
