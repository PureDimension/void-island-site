import type { components, operations } from "../api/generated/schema";
import { requestJson } from "../api/http";

export function getSections(signal?: AbortSignal): Promise<components["schemas"]["Section"][]> {
  return requestJson("/api/v1/blog/sections", signal);
}

export function listPosts(query: NonNullable<operations["listPosts"]["parameters"]["query"]>, signal?: AbortSignal): Promise<components["schemas"]["PostPage"]> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== null && value !== undefined) params.set(key, String(value));
  }
  return requestJson(`/api/v1/blog/posts?${params}`, signal);
}

export function getPost(section: string, slug: string, signal?: AbortSignal): Promise<components["schemas"]["PostDetail"]> {
  return requestJson(`/api/v1/blog/posts/${encodeURIComponent(section)}/${encodeURIComponent(slug)}`, signal);
}
