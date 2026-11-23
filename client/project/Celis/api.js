import { requestJson } from "../../api/http";

/** @param {AbortSignal} [signal] @returns {Promise<import('../../api/generated/schema').components['schemas']['CelisOverview']>} */
export function getOverview(signal) {
  return requestJson("/api/v1/projects/celis/overview", signal);
}
