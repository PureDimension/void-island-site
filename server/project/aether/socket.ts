import type { DefaultEventsMap, Server, Socket } from "socket.io";
import type { DisconnectReason, GameCommand, GameDefinition, Passenger, RoomCommand } from "../../../contracts/aether";
import type { Identity } from "../../identity/session";

export interface AetherSocketData {
  user?: Pick<Passenger, "uuid" | "identityId">;
  identity?: Identity;
  cookie: string;
  roomId?: string;
}
type TrainSocket = Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, AetherSocketData>;
type TrainServer = Server<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, AetherSocketData>;

import { getPassenger, passengerFor, publicPassenger, updatePassenger } from "./passengers";
import { readIdentity, sessionCookie, proxySession } from "../../identity/session";
import { createRooms } from "./rooms";
import { createPresence } from "./presence";
import { createLobby } from "./lobby";

const project = "aether";
const lobbyChannel = "aether:lobby";
const roomChannel = (roomId: string) => "aether:room:" + roomId;

function attachAether(io: TrainServer, { graceMs, games, reconnectMs }: { graceMs?: number; games: readonly GameDefinition[]; reconnectMs?: number }) {
  const sockets = io.sockets.sockets;
  const revoked = new Set<string>();
  const rooms = createRooms({
    games, reconnectMs, changed: roomChanged, departed: roomDeparted, notice: roomNotice,
    seatProfile(uuid) {
      const { username, currentAvatar, role } = getPassenger(uuid)!;
      return { username, avatar: currentAvatar, role };
    },
  });
  const presence = createPresence({
    graceMs,
    changed: () => lobby.changed(),
    disconnected: rooms.waitForReconnect,
  });
  const lobby = createLobby({
    rooms, publicPassenger, online: presence.online,
    publish: snapshot => io.to(lobbyChannel).emit("lobby:snapshot", snapshot),
  });

  function revoke(cookie: string, reason: Exclude<DisconnectReason, "disconnect">) {
    if (!cookie) return;
    if (!revoked.has(cookie)) {
      revoked.add(cookie);
      setTimeout(() => revoked.delete(cookie), 10_000).unref();
    }
    presence.revoke(cookie, reason);
    if (reason === "logout") rooms.logoutWaitingSession(cookie);
    for (const socket of sockets.values()) {
      if (socket.data.cookie !== cookie) continue;
      socket.emit("auth-none");
      socket.disconnect();
    }
  }

  async function logout(request: Request) {
    const cookie = sessionCookie(request.headers, project);
    const response = await proxySession(request, project);
    if (response.status === 204) revoke(cookie, "logout");
    else if (response.status === 503 && cookie && request.headers.get("origin") === process.env.AUTH_ORIGIN) {
      // The auth service may have committed the logout before its reply was lost.
      try {
        const { user } = await readIdentity(project, cookie);
        if (!user) revoke(cookie, "logout");
      } catch { /* The client can retry the same logout. */ }
    }
    return response;
  }

  async function authorized(socket: TrainSocket, active = false) {
    const { user, cookie } = socket.data;
    if (!user) {
      socket.emit("op-feedback", { type: "error", message: "请先登录" });
      return false;
    }
    try {
      const { user: current } = await readIdentity(project, cookie, { renew: active });
      if (!socket.connected || revoked.has(cookie)) return false;
      if (current?.id !== user.identityId) {
        revoke(cookie, "expired");
        return false;
      }
      if (active) socket.emit("session-active");
      return true;
    } catch {
      if (active) socket.emit("op-feedback", { type: "error", message: "暂时无法验证登录状态" });
      return false;
    }
  }

  function roomChanged(roomId: string, publicChanged: boolean) {
    if (publicChanged) lobby.changed();
    for (const id of io.sockets.adapter.rooms.get(roomChannel(roomId)) ?? []) {
      const peer = sockets.get(id);
      if (!peer?.data.user) continue;
      authorized(peer).then(valid => {
        if (!valid) return;
        const view = rooms.view(peer.data.user!.uuid, roomId);
        if (view && peer.rooms.has(roomChannel(roomId))) peer.emit("room-info-update", view);
      });
    }
  }

  function roomNotice(roomId: string, matchId: string | null, playerId: string | null, message: string) {
    for (const id of io.sockets.adapter.rooms.get(roomChannel(roomId)) ?? []) {
      const peer = sockets.get(id);
      const viewer = peer?.data.user?.uuid;
      if (!peer || !viewer || (playerId && viewer !== playerId)) continue;
      authorized(peer).then(valid => {
        if (valid && peer.rooms.has(roomChannel(roomId)) && rooms.view(viewer, roomId)?.matchId === matchId) {
          peer.emit("game-notice", { roomId, message });
        }
      });
    }
  }

  function roomDeparted(roomId: string, players: string[]) {
    for (const id of io.sockets.adapter.rooms.get(roomChannel(roomId)) ?? []) {
      const peer = sockets.get(id);
      if (!peer || !peer.data.user || !players.includes(peer.data.user.uuid)) continue;
      peer.leave(roomChannel(roomId));
      if (peer.data.roomId === roomId) delete peer.data.roomId;
      peer.emit("room-closed", roomId);
    }
  }

  function subscribeRoom(socket: TrainSocket, roomId: string) {
    const previous = socket.data.roomId;
    if (previous && previous !== roomId) socket.leave(roomChannel(previous));
    socket.data.roomId = roomId;
    socket.join(roomChannel(roomId));
  }

  io.use(async (socket, next) => {
    const { origin, cookie } = socket.handshake.headers;
    if ((origin || cookie) && (!process.env.AUTH_ORIGIN || origin !== process.env.AUTH_ORIGIN)) {
      return next(new Error("连接来源无效"));
    }
    try {
      const session = sessionCookie(new Headers({ cookie: cookie || "" }), project);
      socket.data.cookie = session;
      const { user } = await readIdentity(project, session);
      if (user && !revoked.has(session)) {
        const { uuid, identityId } = passengerFor(user);
        socket.data.user = { uuid, identityId };
        socket.data.identity = user;
      }
      next();
    } catch {
      next(new Error("暂时无法读取乘客身份，请重试"));
    }
  });

  io.on("connection", socket => {
    if (revoked.has(socket.data.cookie)) delete socket.data.user;
    const { user, cookie, identity } = socket.data;
    if (user) {
      rooms.restore(user.uuid);
      presence.connect(user.uuid, socket.id, cookie);
      const { username, role, profile, currentAvatar, unlockedAvatars } = getPassenger(user.uuid)!;
      socket.emit("auth-success", {
        account: identity!.account, expiredAt: identity!.expiresAt,
        uuid: user.uuid, username, role, profile,
        currentAvatar, unlockedAvatars: JSON.parse(unlockedAvatars),
        myRoomId: rooms.location(user.uuid),
      });
    } else {
      socket.emit("auth-none");
    }

    // Start commands in arrival order, including commands which await authentication.
    let pending: Promise<unknown> = Promise.resolve();
    function onCommand<Payload>(name: string, handle: (payload: Payload) => unknown) {
      socket.on(name, payload => {
        pending = pending.then(async () => {
          if (!socket.connected) return;
          if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error();
          await handle(payload);
        }).catch(() => socket.emit("op-feedback", { type: "error", message: "操作参数无效" }));
      });
    }

    onCommand<{ field: "username" | "profile" | "currentAvatar"; value: unknown }>("update-profile", async ({ field, value }) => {
      if (!await authorized(socket, true)) return;
      try {
        const saved = updatePassenger(user!.identityId, field, value);
        for (const peer of sockets.values()) {
          if (!peer.data.user || peer.data.user.uuid !== user!.uuid) continue;
          peer.emit("update-success", { field, value: saved });
        }
        if ((field === "username" || field === "currentAvatar") && !rooms.passengerUpdated(user!.uuid)) lobby.changed();
      } catch (error) {
        socket.emit("op-feedback", { type: "error", message: (error as Error).message });
      }
    });

    onCommand<RoomCommand>("room-action", async command => {
      const { action, roomId, requestId } = command;
      if (requestId !== undefined && (typeof requestId !== "string" || requestId.length > 80)) throw new Error();
      const restoring = action === "addPlayer" && roomId && rooms.location(user?.uuid) === roomId;
      if (!await authorized(socket, !restoring)) return;
      const result = await rooms.command(user!, command);
      if (result.currentRoomId) return socket.emit("room-conflict", result);
      if (!result.success) {
        if (result.msg) socket.emit("op-feedback", { type: "error", message: result.msg });
        return;
      }
      if (action === "create") {
        socket.emit("room-created", { roomId: result.roomId });
      } else if (action === "addPlayer") {
        subscribeRoom(socket, roomId!);
        socket.emit("room-joined", roomId);
        socket.emit("room-info-update", rooms.view(user!.uuid, roomId!));
      }
    });

    onCommand<GameCommand>("game-action", async command => {
      if (!await authorized(socket, true) || socket.data.roomId !== command.roomId) return;
      const result = await rooms.gameAction(user!.uuid, command);
      if (result.msg) socket.emit("op-feedback", { type: "error", message: result.msg });
    });

    socket.on("get-available-games", () => socket.emit("available-games-list", rooms.games()));
    socket.on("get-game-meta", ruleId => {
      const meta = rooms.game(ruleId);
      if (meta) socket.emit("game-meta-detail", meta);
      else socket.emit("op-feedback", { type: "error", message: "未找到该规则详情" });
    });
    socket.on("lobby:subscribe", () => {
      socket.join(lobbyChannel);
      socket.emit("lobby:snapshot", lobby.read());
    });
    socket.on("lobby:unsubscribe", () => socket.leave(lobbyChannel));
    socket.on("room:unsubscribe", roomId => {
      if (socket.data.roomId !== roomId) return;
      socket.leave(roomChannel(roomId));
      delete socket.data.roomId;
    });
    socket.on("disconnect", () => {
      if (user) presence.disconnect(user.uuid, socket.id);
    });
  });

  let checking = false;
  const refresh = setInterval(async () => {
    if (checking) return;
    checking = true;
    try {
      const sessions = new Map<string, TrainSocket>();
      for (const socket of sockets.values()) {
        if (socket.data.user) sessions.set(socket.data.cookie, socket);
      }
      await Promise.all([...sessions.values()].map(socket => authorized(socket)));
    } finally {
      checking = false;
    }
  }, 15_000).unref();

  io.httpServer!.on("close", () => {
    clearInterval(refresh);
    presence.close();
    rooms.close();
  });
  return { logout };
}

export { attachAether };
