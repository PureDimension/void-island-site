type Project = "aether" | "lepidEye";

export interface Identity { id: string; account: string; expiresAt: string | null }

function sessionPath(project: Project) {
  return `/api/v1/auth/${project}/session`;
}

function sessionCookie(headers: Headers, project: Project) {
  const prefix = project + "Session=";
  return (headers.get("cookie") || "").split(/;\s*/).find(cookie => cookie.startsWith(prefix)) || "";
}

function authRequest(path: string, options: RequestInit) {
  return fetch(new URL(path, process.env.AUTH_SERVICE_URL || "http://127.0.0.1:8011"), {
    ...options, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000),
  });
}

function copyCookies(source: Response, target: Headers) {
  for (const cookie of source.headers.getSetCookie()) target.append("Set-Cookie", cookie);
}

async function proxySession(request: Request, project: Project) {
  try {
    const headers = new Headers();
    for (const name of ["origin", "content-type", "x-sync-expiry"]) {
      if (request.headers.has(name)) headers.set(name, request.headers.get(name)!);
    }
    headers.set("cookie", sessionCookie(request.headers, project));
    const response = await authRequest(sessionPath(project), {
      method: request.method, headers,
      body: request.method === "POST" ? await request.text() : undefined,
    });
    const outgoing = new Headers({ "Cache-Control": "private, no-store" });
    if (response.headers.has("content-type")) outgoing.set("content-type", response.headers.get("content-type")!);
    copyCookies(response, outgoing);
    return new Response(response.body, { status: response.status, headers: outgoing });
  } catch {
    return Response.json({ error: { code: "authUnavailable", message: "登录服务暂时不可用" } },
      { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

async function readIdentity(project: Project, cookie: string, { renew = false } = {}): Promise<{user: Identity | null; response?: Response}> {
  if (!cookie) return { user: null };
  const headers: Record<string, string> = { cookie };
  if (renew) headers["X-Auth-Service"] = process.env.AUTH_INTERNAL_KEY!;
  const response = await authRequest(renew ? `/internal/auth/${project}/activity` : sessionPath(project), {
    method: renew ? "POST" : "GET", headers,
  });
  if (!response.ok) throw new Error("登录服务暂时不可用");
  const { user } = await response.json() as { user: Identity | null };
  return { user, response };
}

async function identityExists(project: Project, id: string): Promise<boolean> {
  const response = await authRequest(`/internal/auth/${project}/accounts/${encodeURIComponent(id)}`, {
    headers: { "X-Auth-Service": process.env.AUTH_INTERNAL_KEY! },
  });
  if (!response.ok) throw new Error("暂时无法确认账号");
  const { exists } = await response.json() as { exists: boolean };
  return exists;
}

type AccountIssue = { account: string; password: string; expiresAt: string | null; publicId?: string };
type AccountIssueResult =
  | { success: true; user: Identity; cookies: string[] }
  | { success: false; status: number; error?: { code: string; message: string } };

async function issueIdentity(project: Project, requestHeaders: Headers, account: AccountIssue): Promise<AccountIssueResult> {
  const response = await authRequest(`/internal/auth/${project}/accounts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Auth-Service": process.env.AUTH_INTERNAL_KEY!,
      cookie: sessionCookie(requestHeaders, project),
    },
    body: JSON.stringify(account),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    return { success: false, status: response.status, error: body?.error };
  }
  const { user } = await response.json() as { user: Identity };
  return { success: true, user, cookies: response.headers.getSetCookie() };
}

export { proxySession, readIdentity, sessionCookie, copyCookies, identityExists, issueIdentity };
