export type Credentials = { account: string; password: string; nickname?: string };
export type Ticket = { account: string; password?: string; expiresAt: string | null };
type SessionResult = Ticket | { user: { id: string; account: string; expiresAt: string | null } } | null;

function projectSession(project: "aether" | "lepidEye") {
  const sessionUrl = `/api/v1/auth/${project}/session`;
  const updates = typeof window !== "undefined" && typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel(project + "-session") : null;

  return {
    async change(credentials?: Credentials | Record<string, never>, url = sessionUrl): Promise<SessionResult> {
      const response = await fetch(url, credentials ? {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(credentials),
      } : { method: "DELETE" });
      const result = response.status === 204 ? null : await response.json();
      if (!response.ok) throw new Error(result?.error?.message || "操作失败，请重试");
      updates?.postMessage("changed");
      return result;
    },
    onChange(listener: (event: MessageEvent) => void) {
      updates?.addEventListener("message", listener);
      return () => updates?.removeEventListener("message", listener);
    },
    syncExpiry() {
      return fetch(sessionUrl, { headers: { "X-Sync-Expiry": "1" }, cache: "no-store" });
    },
  };
}

export const aetherSession = projectSession("aether");
export const lepidEyeSession = projectSession("lepidEye");
