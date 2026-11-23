import { requestJson } from "../api/http";

/** @param {AbortSignal} [signal] @returns {Promise<import('../api/generated/schema').components['schemas']['Home']>} */
export function getHome(signal) {
  return requestJson("/api/v1/home", signal);
}
