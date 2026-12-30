import { getAccessLevel } from "./access";
import { readIdentity, sessionCookie, copyCookies } from "../../identity/session";
import { addLepidEyeRecord, mutateLepidEyeRecord } from "./repository";

async function handleRecordRequest(request: Request) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  const reject = (status: number, code: string, message: string) => Response.json({ error: { code, message } }, { status, headers });
  const cookie = sessionCookie(request.headers, "lepidEye");
  if (!cookie) return reject(401, "loginRequired", "请先登录");
  if (!process.env.AUTH_ORIGIN || request.headers.get("origin") !== process.env.AUTH_ORIGIN) {
    return reject(403, "invalidOrigin", "请求来源无效");
  }
  try {
    const { user } = await readIdentity("lepidEye", cookie);
    if (!user) return reject(401, "loginRequired", "请先登录");
    if (getAccessLevel(user) !== "creator") return reject(403, "editorRequired", "当前账号没有编辑权限");
    const renewed = await readIdentity("lepidEye", cookie, { renew: true });
    if (renewed.user?.id !== user.id) return reject(401, "loginRequired", "请重新登录");
    copyCookies(renewed.response!, headers);
  } catch {
    return reject(503, "authUnavailable", "暂时无法验证登录状态");
  }

  const { entity, action, id, payload } = await request.json().catch(() => null) ?? {};
  if (!["event", "plan"].includes(entity) || !["create", "update", "delete"].includes(action) ||
      (action !== "create" && (!Number.isSafeInteger(id) || id < 1)) ||
      (action !== "delete" && (!payload || typeof payload !== "object" || Array.isArray(payload)))) {
    return reject(400, "invalidRecord", "记录参数无效");
  }
  try {
    const result = action === "create"
      ? addLepidEyeRecord({ entity, payload })
      : mutateLepidEyeRecord({ entity, action, id, payload });
    return Response.json(result, { headers });
  } catch (error) {
    return reject(400, "invalidRecord", (error as Error).message || "操作失败");
  }
}
export { handleRecordRequest };
