import { randomBytes, randomInt } from "node:crypto";
import { nicknameValue, reserveNickname, findNicknameClaim, confirmNicknameClaim, releaseNicknameClaim } from "./passengers";
import { identityExists, issueIdentity } from "../../identity/session";

async function claimNickname(nickname: string) {
  // If an earlier issuance lost its reply, check the account before releasing its name.
  const pending = findNicknameClaim(nickname);
  if (pending && Date.now() - pending.createdAt > 60000) {
    if (await identityExists("aether", pending.identityId)) confirmNicknameClaim(pending.identityId);
    else releaseNicknameClaim(pending.identityId);
  }
  return reserveNickname(nickname);
}

async function issueTicket(request: Request, kind: "permanent" | "temporary") {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  const fail = (status: number, code: string, message: string) => Response.json({ error: { code, message } }, { status, headers });
  if (!process.env.AUTH_ORIGIN || request.headers.get("origin") !== process.env.AUTH_ORIGIN) {
    return fail(403, "invalidOrigin", "请求来源无效");
  }

  const permanent = kind === "permanent";
  let credentials, nickname, publicId;
  if (permanent) {
    const body = await request.json().catch(() => null);
    if (!request.headers.get("content-type")?.startsWith("application/json") ||
        !body || typeof body.account !== "string" || !body.account.trim() ||
        typeof body.password !== "string" || !body.password || Object.keys(body).some(key => !["account", "password", "nickname"].includes(key))) {
      return fail(400, "invalidRequest", "请填写账号和密码");
    }
    const account = body.account.trim().normalize("NFKC");
    if (/^[0-9]{9}$/.test(account)) return fail(400, "reservedAccount", "九位数字账号用于临时车票，请换一个账号");
    try {
      nickname = nicknameValue(body.nickname);
    } catch (error) {
      return fail(400, "invalidNickname", (error as Error).message);
    }
    credentials = { account, password: body.password };
  }
  const expiresAt = permanent ? null : new Date(Date.now() + 72 * 3600000).toISOString();
  try {
    if (permanent) {
      try {
        publicId = await claimNickname(nickname!);
      } catch (error) {
        if ((error as {code?: string}).code === "SQLITE_CONSTRAINT_UNIQUE") return fail(409, "nicknameTaken", "该昵称已被占用");
        throw error;
      }
    }
    for (let attempt = 0; attempt < 4; attempt++) {
      const { account, password } = credentials ?? {
        account: String(randomInt(100000000, 1000000000)), password: randomBytes(12).toString("base64url"),
      };
      const result = await issueIdentity("aether", request.headers, { account, password, expiresAt, publicId });
      if (!result.success) {
        if ([400, 409, 429].includes(result.status)) {
          if (publicId) releaseNicknameClaim(publicId);
          const { error } = result;
          if (!permanent && error?.code === "accountTaken") continue;
          if (error) return fail(result.status, error.code, error.message);
        }
        break;
      }
      const { user, cookies } = result;
      if (publicId) {
        if (user.id !== publicId) throw new Error("签发身份不一致");
        confirmNicknameClaim(publicId);
      }
      for (const cookie of cookies) headers.append("Set-Cookie", cookie);
      const ticket: { account: string; expiresAt: string | null; password?: string } = { account: user.account, expiresAt: user.expiresAt };
      if (!permanent) ticket.password = password;
      return Response.json(ticket, { status: 201, headers });
    }
  } catch { /* Authentication service may be offline. */ }
  return fail(503, "authUnavailable", "暂时无法签发车票");
}
export { issueTicket };
