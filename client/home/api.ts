import type { components } from "../api/generated/schema";
import { requestJson } from "../api/http";

export function getHome(signal?: AbortSignal): Promise<components["schemas"]["Home"]> {
  return requestJson("/api/v1/home", signal);
}
