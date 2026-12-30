const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createServer } = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { Server } = require("socket.io");
const { io: connect } = require("socket.io-client");

function next(socket, name, matches = () => true, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { socket.off(name, receive); reject(new Error("Waiting for " + name)); }, timeoutMs);
    function receive(value) {
      if (!matches(value)) return;
      clearTimeout(timeout);
      socket.off(name, receive);
      resolve(value);
    }
    socket.on(name, receive);
  });
}

test("大厅连接与房间链路：快照、操作版本、断线恢复、会话退出", async t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "aether-lobby-"));
  const cwd = process.cwd();
  const http = createServer();
  const io = new Server(http);
  const clients = [];
  try {
    fs.symlinkSync(path.resolve(__dirname, "../game-scripts"), path.join(directory, "game-scripts"), "dir");
    fs.symlinkSync(path.resolve(__dirname, "../server"), path.join(directory, "server"), "dir");
    process.chdir(directory);
    const { attachAether } = require("../.server-build/server/project/aether/socket");
    const { loadGames } = require("../.server-build/server/project/aether/gameRegistry");
    const origin = "http://localhost:3000";
    t.after(() => { delete process.env.AUTH_ORIGIN; });
    process.env.AUTH_ORIGIN = origin;
    const sessions = new Map([["host", "host"], ["host2", "host"], ["rider", "rider"], ["rider2", "rider"]]);
    let holdHandshake;
    let handshakeStarted;
    let loseLogoutReply;
    t.mock.method(global, "fetch", async (url, options) => {
      const session = new Headers(options.headers).get("cookie")?.split("=")[1];
      if (options.method === "DELETE") {
        sessions.delete(session);
        if (loseLogoutReply) throw new Error("Response lost");
        return new Response(null, { status: 204 });
      }
      const account = sessions.get(session);
      if (holdHandshake && session === "host2") {
        handshakeStarted();
        await holdHandshake;
      }
      return Response.json({ user: account ? { id: account, account, expiresAt: null } : null });
    });
    const games = loadGames('["rps","LibraryRun1"]');
    const aether = attachAether(io, { games, graceMs: 150, reconnectMs: 550 });
    const logout = session => aether.logout(new Request(origin, {
      method: "DELETE", headers: { origin, cookie: "aetherSession=" + session },
    }));
    await new Promise(resolve => http.listen(0, "127.0.0.1", resolve));
    function makeClient(session) {
      const socket = connect("http://127.0.0.1:" + http.address().port, {
        transports: ["websocket"], forceNew: true, autoConnect: false,
        extraHeaders: { origin, ...(session && { cookie: "aetherSession=" + session }) },
      });
      clients.push(socket);
      return socket;
    }
    async function client(session, authenticated = Boolean(session)) {
      const socket = makeClient(session);
      const ready = next(socket, authenticated ? "auth-success" : "auth-none");
      socket.connect();
      return { socket, user: await ready };
    }
    function snapshot(socket, predicate) {
      const result = next(socket, "lobby:snapshot", predicate);
      socket.emit("lobby:subscribe");
      return result;
    }
    function act(socket, action, roomId, data = {}, options = {}) {
      socket.emit("room-action", { action, roomId, data, ...options });
    }

    const { socket: visitor } = await client();
    const { socket: host, user: captain } = await client("host");
    const { socket: otherDevice } = await client("host2");
    let { socket: rider, user: passenger } = await client("rider");
    const availableGames = next(visitor, "available-games-list");
    visitor.emit("get-available-games");
    assert.deepEqual(await availableGames, games.map(game => game.meta));
    const lobby = await snapshot(visitor);
    assert.equal(lobby.players.length, 2);
    assert.deepEqual(Object.keys(lobby.players[0]).sort(), ["avatar", "playerId", "roomId", "username"]);
    assert.equal(lobby.rooms.length, 0);
    assert.equal(lobby.players.find(p => p.playerId === captain.uuid).roomId, null);

    const denied = next(visitor, "op-feedback");
    act(visitor, "create", undefined, { ruleId: "rps" });
    assert.equal((await denied).message, "请先登录");

    const created = next(host, "room-created");
    act(host, "create", undefined, {}, { requestId: "create-1" });
    const { roomId } = await created;
    const retried = next(otherDevice, "room-created");
    act(otherDevice, "create", undefined, { ruleId: "rps" }, { requestId: "create-1" });
    assert.deepEqual(await retried, { roomId });
    assert.equal((await snapshot(visitor)).players.find(p => p.playerId === captain.uuid).roomId, roomId);

    const hostView = next(host, "room-info-update");
    act(host, "addPlayer", roomId);
    const outdated = await hostView;
    const joined = next(rider, "room-info-update");
    act(rider, "addPlayer", roomId);
    await joined;
    const newName = "新的乘客昵称";
    const profile = next(otherDevice, "update-success");
    const renamedSeat = next(host, "room-info-update", room => room.seats[0].username === newName);
    otherDevice.emit("update-profile", { field: "username", value: newName });
    assert.equal((await profile).value, newName);
    assert.equal((await renamedSeat).seats[0].username, newName);
    assert.equal((await snapshot(visitor)).players.find(player => player.playerId === captain.uuid).username, newName);

    const ready = next(host, "room-info-update", room => room.readyStatus[passenger.uuid]);
    act(rider, "setReady", roomId, { ready: true });
    const latest = await ready;
    const conflict = next(host, "op-feedback");
    act(host, "startGame", roomId, {}, { expectedVersion: outdated.version });
    assert.match((await conflict).message, /状态已更新/);
    const started = next(visitor, "lobby:snapshot", data => data.rooms[0]?.status === "PLAYING");
    const privateView = next(host, "room-info-update", room => room.status === "PLAYING");
    act(host, "startGame", roomId, {}, { expectedVersion: latest.version });
    const summary = (await started).rooms[0];
    assert.deepEqual(Object.keys(summary).sort(), ["meta", "roomId", "roomName", "ruleId", "seats", "status"]);
    assert.deepEqual(Object.keys(summary.seats[0]), ["avatar"]);
    const playing = await privateView;
    assert.equal(playing.gameView.data.phase, "PLAYING");
    const hostChoice = next(host, "room-info-update", view => view.gameView?.data.playerChoices[captain.uuid]);
    const riderChoice = next(rider, "room-info-update", view => view.gameView?.data.playerChoices[captain.uuid]);
    host.emit("game-action", { roomId, matchId: "previous-match", action: "cast", data: { choice: "paper", round: 1 } });
    host.emit("game-action", { roomId, matchId: playing.matchId, action: "cast", data: { choice: "rock", round: 1 } });
    assert.equal((await hostChoice).gameView.data.playerChoices[captain.uuid], "rock");
    assert.equal((await riderChoice).gameView.data.playerChoices[captain.uuid], "WAITING");

    const reveal = next(host, "room-info-update", view => view.gameView?.data.phase === "REVEAL");
    const secondRound = next(host, "room-info-update", view => view.gameView?.data.round === 2, 7500);
    rider.emit("game-action", { roomId, matchId: playing.matchId, action: "cast", data: { choice: "rock", round: 1 } });
    assert.equal((await reveal).gameView.data.playerChoices[passenger.uuid], "rock");
    assert.deepEqual((await secondRound).gameView.data.playerChoices, {});
    const staleRound = next(host, "op-feedback");
    host.emit("game-action", { roomId, matchId: playing.matchId, action: "cast", data: { choice: "rock", round: 1 } });
    assert.match((await staleRound).message, /当前回合/);

    function riderPresence(data) {
      return data.players.find(p => p.playerId === passenger.uuid);
    }
    const waiting = next(host, "room-info-update", view => view.seats.some(seat => seat?.uuid === passenger.uuid && seat.reconnectUntil));
    rider.disconnect();
    const waitingView = await waiting;
    assert.equal(waitingView.seats.find(seat => seat.uuid === passenger.uuid).reconnectUntil - waitingView.serverTime <= 550, true);
    assert.equal(riderPresence(await snapshot(visitor)).roomId, roomId);
    const recovered = next(host, "room-info-update", view => view.seats.some(seat => seat?.uuid === passenger.uuid && !seat.reconnectUntil));
    ({ socket: rider } = await client("rider"));
    await recovered;
    await new Promise(resolve => setTimeout(resolve, 575));
    assert.equal(riderPresence(await snapshot(visitor)).roomId, roomId);

    sessions.delete("rider");
    const expired = next(rider, "auth-none");
    act(rider, "setReady", roomId, { ready: false });
    await expired;
    const held = await snapshot(visitor);
    assert.equal(riderPresence(held), undefined);
    assert.equal(held.rooms[0].seats.filter(Boolean).length, 2);

    ({ socket: rider } = await client("rider2"));
    assert.equal(riderPresence(await snapshot(visitor)).roomId, roomId);
    const offline = next(visitor, "lobby:snapshot", data => !riderPresence(data));
    const departed = next(visitor, "lobby:snapshot", data => data.rooms[0]?.seats.filter(Boolean).length === 1);
    const settlement = next(host, "room-info-update", view => view.status === "FINISHED");
    rider.disconnect();
    assert.equal((await offline).rooms[0].seats.filter(Boolean).length, 2);
    const afterTimeout = await departed;
    const { winners, ranking } = (await settlement).settlement;
    assert.deepEqual(winners.map(player => player.playerId), [captain.uuid]);
    assert.deepEqual(ranking.map(({ playerId, rank }) => [playerId, rank]), [[captain.uuid, 1], [passenger.uuid, 2]]);
    assert.equal(afterTimeout.rooms[0].seats.filter(Boolean).length, 1);

    const closed = next(visitor, "lobby:snapshot", data => !data.rooms.length);
    act(host, "closeRoom", roomId);
    await closed;
    let libraryRoom;
    async function startLibrary() {
      const created = next(host, "room-created");
      act(host, "create", undefined, { ruleId: "LibraryRun1" });
      const { roomId } = await created;
      const view = next(host, "room-info-update");
      act(host, "addPlayer", roomId);
      const { version } = await view;
      const story = next(host, "room-info-update", room => room.gameView?.data.phase === "STORY");
      act(host, "startGame", roomId, {}, { expectedVersion: version });
      libraryRoom = await story;
      assert.equal(libraryRoom.ruleId, "LibraryRun1");
      const modeSelect = await playLibrary("next-story", { sceneId: "intro", pageIndex: 0 });
      assert.equal(modeSelect.gameView.data.phase, "MODE_SELECT");
    }
    async function playLibrary(action, data = {}) {
      const updated = next(host, "room-info-update");
      const { roomId, matchId } = libraryRoom;
      host.emit("game-action", { roomId, matchId, action, data });
      libraryRoom = await updated;
      return libraryRoom;
    }

    await startLibrary();
    await playLibrary("select-mode", { mode: "story", jumpTarget: "finalStory" });
    const pageCount = libraryRoom.gameView.data.story.pages.length;
    for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
      const { sceneId } = libraryRoom.gameView.data.story;
      await playLibrary("next-story", { sceneId, pageIndex });
    }
    assert.equal(libraryRoom.status, "FINISHED");
    assert.equal(libraryRoom.settlement.view.viewKey, "LibraryRun1");
    assert.equal(libraryRoom.settlement.view.data.finalResults.outcome, "victory");
    assert.deepEqual(libraryRoom.settlement.winners.map(player => player.playerId), [captain.uuid]);
    assert.ok(libraryRoom.settlement.endsAt > libraryRoom.serverTime);
    const libraryClosed = next(visitor, "lobby:snapshot", data => !data.rooms.length);
    act(host, "closeRoom", libraryRoom.roomId);
    await libraryClosed;

    await startLibrary();
    await playLibrary("select-mode", { mode: "challenge", jumpTarget: "stage1Battle" });
    const attack = { attackerId: "p-robot", targetId: "e-alpha" };
    await playLibrary("set-overload", { power: 1 });
    const defeated = await playLibrary("attack", attack);
    assert.equal(defeated.status, "PLAYING");
    assert.equal(defeated.gameView.data.pendingDefeat.outcome, "defeat");
    assert.equal(defeated.gameView.data.finalResults, null);
    const undone = await playLibrary("undo");
    assert.equal(undone.gameView.data.phase, "BATTLE");
    assert.equal(undone.gameView.data.pendingDefeat, null);
    await playLibrary("attack", attack);
    const gaveUp = await playLibrary("give-up");
    assert.equal(gaveUp.status, "FINISHED");
    assert.deepEqual(gaveUp.settlement.winners, []);
    assert.equal(gaveUp.settlement.view.viewKey, "LibraryRun1");
    assert.equal(gaveUp.settlement.view.data.finalResults.outcome, "defeat");

    assert.equal((await logout("host")).status, 204);
    assert.equal((await snapshot(visitor)).players.length, 1);

    // A late successful handshake from before logout must not restore the old session.
    let release;
    const handshake = new Promise(resolve => { handshakeStarted = resolve; });
    holdHandshake = new Promise(resolve => { release = resolve; });
    const late = makeClient("host2");
    const lateGuest = next(late, "auth-none");
    late.connect();
    await handshake;
    holdHandshake = null;
    loseLogoutReply = true;
    const final = next(visitor, "lobby:snapshot", data => !data.players.length);
    assert.equal((await logout("host2")).status, 503);
    release();
    await lateGuest;
    assert.deepEqual((await final).rooms, []);
    loseLogoutReply = false;
    assert.equal((await logout("host2")).status, 204);
  } finally {
    clients.forEach(socket => socket.disconnect());
    await new Promise(resolve => io.close(resolve));
    process.chdir(cwd);
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("关闭对局后取消计时并丢弃在途脚本指令", async () => {
  const { createMatch } = require("../.server-build/server/project/aether/match");
  const notices = [];
  let resolveAction;
  let actionStarted;
  let commits = 0;
  const entered = new Promise(resolve => { actionStarted = resolve; });
  const action = new Promise(resolve => { resolveAction = resolve; });
  const player = { uuid: "player" };
  const match = createMatch({
    script: {
      events: ["playerLeft", "matchClosed"],
      handleEvent({ event, state, occurredAt }) {
        notices.push(event);
        if (event.type === "matchStarted") return {
          state: { value: 0 },
          effects: [{ type: "scheduleTimer", timerId: "reveal", at: occurredAt + 100 }],
        };
        if (event.type === "playerAction") {
          actionStarted();
          return action;
        }
        return { state };
      },
    },
    players: [player], seats: () => [player], active: () => true,
    started() {}, changed() { commits++; }, settle() {}, notify() {},
  });

  assert.equal((await match.dispatch({ type: "matchStarted" })).success, true);
  const pending = match.dispatch({ type: "playerAction", playerId: player.uuid });
  await entered;
  match.close("roomClosed", { type: "playerLeft", playerId: player.uuid, reason: "voluntary" });
  await Promise.resolve();
  assert.deepEqual(notices.slice(-2).map(event => event.type), ["playerLeft", "matchClosed"]);
  resolveAction({ state: { value: 1 } });
  assert.equal((await pending).success, false);
  await new Promise(resolve => setTimeout(resolve, 125));
  assert.equal(commits, 1);
  assert.equal(notices.some(event => event.type === "timerFired"), false);
});


test("游戏名单只加载部署选中的脚本并保持名单顺序", () => {
  const { loadGames } = require("../.server-build/server/project/aether/gameRegistry");
  assert.deepEqual(loadGames('["LibraryRun1","rps"]').map(game => game.meta.id), ["LibraryRun1", "rps"]);
  assert.deepEqual(loadGames('["LibraryRun1"]').map(game => game.meta.id), ["LibraryRun1"]);
  assert.deepEqual(loadGames("[]"), []);
  assert.throws(() => loadGames('["rps","rps"]'), /无重复/);
  assert.throws(() => loadGames('["missing"]'), /Cannot find module/);
});
