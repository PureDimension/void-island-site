import type { Identity } from "../../identity/session";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import matter from "gray-matter";
import { ApiError, respond } from "../../http/errors";
import { readIdentity, sessionCookie } from "../../identity/session";
import { getAccessLevel } from "./access";
import { getPermissionMatrix } from "./visibility";
import { db } from "./database";
import { initLepidEyeDatabase } from "./migrations";
import { timeline, plans, statistics, statuses, categories } from "./queries";
import { editorForm, editorPicker } from "./editorReads";
import { wallTime, dateKey } from "./occurrences";

function bad() { throw new ApiError(400, "invalidQuery", "查询参数无效"); }

async function handleRead(request: Request, resource: string) {
  const response = await respond(() => queryResource(request, resource));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

async function queryResource(request: Request, resource: string) {
  let user;
  try {
    ({ user } = await readIdentity("lepidEye", sessionCookie(request.headers, "lepidEye")));
  } catch {
    throw new ApiError(503, "authUnavailable", "暂时无法验证登录状态");
  }
  if (resource === "overview") {
    const accessLevel = getAccessLevel(user);
    const description = await readFile(join(process.cwd(), "project/LepidEye/description.md"), "utf8")
      .then(source => matter(source).content)
      .catch(error => {
        if (error.code !== "ENOENT") throw error;
        return "文档暂未接入。";
      });
    return { description, viewerName: user?.account ?? null, accessLevel, permissionMatrix: getPermissionMatrix(accessLevel) };
  }
  initLepidEyeDatabase();
  return readSnapshot(user, resource, new URL(request.url).searchParams);
}

// The page rows, their nodes and category choices refer to one SQLite snapshot.
const readSnapshot = db.transaction((user: Identity | null, resource: string, params: URLSearchParams) => {
  const role = getAccessLevel(user);
  const category = params.get("category");
  const page = Number(params.get("page") ?? 1);
  if (!Number.isSafeInteger(page) || page < 1 || page > 10000000) return bad();
  if (resource === "timeline") {
    const start = params.get("start");
    if (start !== null) {
      const t = wallTime(start + "T00:00:00");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !Number.isFinite(t) || dateKey(t) !== start) return bad();
    }
    return { ...timeline(role, start, category), ...(!params.has("start") && { categories: categories("event", role) }) };
  }
  if (resource === "plans") {
    const selected = params.has("status") ? params.getAll("status") : ["primary", "active"];
    if (selected.some(s => !statuses.includes(s))) return bad();
    return { ...plans(role, category, [...new Set(selected)], page), categories: categories("plan", role) };
  }
  if (resource === "statistics") {
    const days = Number(params.get("days") ?? 7);
    return [1, 7, 15, 30].includes(days) ? statistics(role, days) : bad();
  }
  if (!user || role !== "creator") throw new ApiError(user ? 403 : 401, "editorRequired", "需要蝶眼编辑权限");
  const entity = params.get("entity");
  if (entity !== "event" && entity !== "plan") return bad();
  if (resource === "picker") return editorPicker(entity, params, page);
  const id = params.has("id") ? Number(params.get("id")) : null;
  if (id !== null && (!Number.isSafeInteger(id) || id < 1)) return bad();
  const result = editorForm(entity, id);
  if (!result) throw new ApiError(404, "recordMissing", "记录已不存在");
  return result;
});
export { handleRead };
