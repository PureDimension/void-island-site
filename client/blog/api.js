import { requestJson } from "../api/http";

/** @param {AbortSignal} [signal] @returns {Promise<import('../api/generated/schema').components['schemas']['Section'][] >} */
export function getSections(signal) {
  return requestJson("/api/v1/blog/sections", signal);
}

/**
 * @param {import('../api/generated/schema').operations['listPosts']['parameters']['query']} query
 * @param {AbortSignal} [signal]
 * @returns {Promise<import('../api/generated/schema').components['schemas']['PostPage']>}
 */
export function listPosts(query, signal) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== null && value !== undefined) params.set(key, String(value));
  }
  return requestJson(`/api/v1/blog/posts?${params}`, signal);
}

/**
 * @param {string} section
 * @param {string} slug
 * @param {AbortSignal} [signal]
 * @returns {Promise<import('../api/generated/schema').components['schemas']['PostDetail']>}
 */
export function getPost(section, slug, signal) {
  return requestJson(`/api/v1/blog/posts/${encodeURIComponent(section)}/${encodeURIComponent(slug)}`, signal);
}
