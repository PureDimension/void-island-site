const { test } = require("node:test");
const assert = require("node:assert/strict");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");

test("永久车票预留昵称，重复申请和认证中断后仍能正确认领", async t => {
  const directory = mkdtempSync(path.join(tmpdir(), "aether-nickname-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const origin = "http://localhost:3327";
  process.env.AUTH_ORIGIN = origin;
  process.env.AETHER_DB = path.join(directory, "train.db");
  const { issueTicket } = require("../.server-build/server/project/aether/tickets");
  const { passengerFor, updatePassenger } = require("../.server-build/server/project/aether/passengers");
  const accounts = new Map();
  let failure;
  t.mock.method(global, "fetch", async (url, options) => {
    if (!options.body) return Response.json({ exists: [...accounts.values()].some(u => url.pathname.endsWith(u.id)) });
    const { publicId: id, account, expiresAt } = JSON.parse(options.body);
    if (failure === "unavailable") throw new Error("offline");
    if (accounts.has(account)) return Response.json({ error: { code: "accountTaken" } }, { status: 409 });
    const user = { account, id, expiresAt };
    accounts.set(account, user);
    if (failure === "lost reply") throw new Error("connection lost");
    return Response.json({ user }, { status: 201 });
  });
  function apply(account, nickname) {
    return issueTicket(new Request(origin, {
      method: "POST", headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ account, password: "test password", nickname }),
    }), "permanent");
  }
  assert.equal((await apply("one", " ")).status, 400);
  const results = await Promise.all([apply("one", " 云雀 "), apply("two", "云雀")]);
  assert.deepEqual(results.map(r => r.status).sort(), [201, 409]);
  assert.equal(accounts.size, 1);
  const [first] = accounts.values();
  assert.equal(passengerFor(first).username, "云雀");
  assert.equal((await apply(first.account, "可重试")).status, 409);
  assert.equal((await apply("three", "可重试")).status, 201);
  assert.throws(() => updatePassenger(first.id, "username", "可重试"), /已被占用/);

  failure = "lost reply";
  assert.equal((await apply("four", "持久昵称")).status, 503);
  assert.equal(passengerFor(accounts.get("four")).username, "持久昵称");
  failure = "unavailable";
  assert.equal((await apply("five", "空余昵称")).status, 503);
  failure = null;
  const later = Date.now() + 120000;
  t.mock.method(Date, "now", () => later);
  assert.equal((await apply("six", "持久昵称")).status, 409);
  assert.equal((await apply("five", "空余昵称")).status, 201);
});
