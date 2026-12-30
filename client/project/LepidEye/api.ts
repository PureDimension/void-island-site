import type { components } from "@/client/api/generated/schema";
const base = "/api/v1/projects/lepid-eye/";

export async function writeRecord(record: { entity: "event" | "plan"; action: "create" | "update" | "delete"; id?: number; payload?: components["schemas"]["RecordPayload"] }) {
  const response = await fetch(base + "records", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(record)
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error?.message ?? "操作失败");
  }
}

export async function readPanel<T>(query: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(base + query, { signal, cache: "no-store" });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error?.message || "读取失败");
  }
  return response.json();
}

export function getOverview(signal?: AbortSignal) {
  return readPanel<components["schemas"]["Overview"]>("overview", signal);
}
