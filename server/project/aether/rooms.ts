import type { CommandResult, DepartureReason, DisconnectReason, GameCommand, GameDefinition, MatchEvent, Passenger, RoomCommand, RoomView } from "../../../contracts/aether";
import { randomInt } from "node:crypto";
import Room, { type SeatProfile } from "./room";

interface Occupancy {
  roomId: string;
  reconnectUntil?: number;
  session?: string;
  timer?: NodeJS.Timeout;
}

interface RoomOptions {
  seatProfile: (uuid: string) => SeatProfile;
  changed: (roomId: string, publicChanged: boolean) => void;
  departed: (roomId: string, playerIds: string[]) => void;
  notice?: (roomId: string, matchId: string | null, playerId: string | null, message: string) => void;
  games: readonly GameDefinition[];
  reconnectMs?: number;
}

const operations = new Set(["addPlayer", "changeSeat", "setReady", "updateConfig", "kickPlayer", "transferHost", "closeRoom", "startGame"]);

function createRooms({ seatProfile, changed, departed, notice, games, reconnectMs = 300_000 }: RoomOptions) {
  const definitions = new Map(games.map(game => [game.meta.id, game]));
  const rooms = new Map<string, Room>();
  const occupancies = new Map<string, Occupancy>();
  const creations = new Map<string, string>();
  let revision = 0;

  function publish(room: Room, publicChanged: boolean) {
    if (rooms.get(room.roomId) !== room) return;
    room.revision = ++revision;
    changed(room.roomId, publicChanged);
  }

  function occupy(playerId: string, roomId: string) {
    occupancies.set(playerId, { roomId });
  }

  function remove(room: Room, playerIds: string[], departure?: MatchEvent) {
    for (const playerId of playerIds) {
      clearTimeout(occupancies.get(playerId)?.timer);
      occupancies.delete(playerId);
    }
    if (!room.seats.some(Boolean)) {
      rooms.delete(room.roomId);
      room.dispose(departure);
    }
    departed(room.roomId, playerIds);
    if (rooms.has(room.roomId)) publish(room, true);
    else changed(room.roomId, true);
  }

  function depart(playerId: string, expected: Occupancy | undefined, reason: DepartureReason) {
    if (!expected || occupancies.get(playerId) !== expected) return false;
    const room = rooms.get(expected.roomId);
    const result = room?.removePlayer({ uuid: playerId });
    if (!result?.success) return false;
    if (room!.hostId === playerId) room!.hostId = room!.seats.find(Boolean)?.uuid;
    if (!result.isEmpty) room!.playerEvent({ type: "playerLeft", playerId, reason });
    remove(room!, [playerId], { type: "playerLeft", playerId, reason });
    return true;
  }

  function waitForReconnect(playerId: string, session: string, reason: DisconnectReason) {
    const current = occupancies.get(playerId);
    if (!current) return;
    if (reason === "logout") return depart(playerId, current, reason);
    if (current.timer) return;
    const room = rooms.get(current.roomId)!;
    const reconnectUntil = Date.now() + reconnectMs;
    const seat = room.seats.find(seat => seat?.uuid === playerId)!;
    const waiting: Occupancy = { roomId: current.roomId, session, reconnectUntil };
    waiting.timer = setTimeout(() => depart(playerId, waiting, "reconnectTimeout"), reconnectMs).unref();
    occupancies.set(playerId, waiting);
    seat.reconnectUntil = reconnectUntil;
    publish(room, false);
    room.playerEvent({ type: "playerReconnectPending", playerId, reconnectUntil, reason });
  }

  function restore(playerId: string) {
    const current = occupancies.get(playerId);
    if (!current?.timer) return;
    if (Date.now() >= current.reconnectUntil!) {
      depart(playerId, current, "reconnectTimeout");
      return;
    }
    clearTimeout(current.timer);
    const room = rooms.get(current.roomId)!;
    const seat = room.seats.find(seat => seat?.uuid === playerId)!;
    delete seat.reconnectUntil;
    occupy(playerId, current.roomId);
    publish(room, false);
    room.playerEvent({ type: "playerReconnected", playerId });
  }

  function create(user: Pick<Passenger, "uuid">, ruleId: string | undefined, requestId?: string): CommandResult {
    const key = requestId && JSON.stringify([user.uuid, requestId]);
    if (key && creations.has(key)) return { success: true, roomId: creations.get(key) };
    const currentRoomId = occupancies.get(user.uuid)?.roomId;
    if (currentRoomId) return { currentRoomId };
    const game = ruleId === undefined ? games[0] : definitions.get(ruleId);
    if (!game) return { msg: ruleId === undefined ? "当前没有可用游戏" : "未知的游戏规则" };
    if (rooms.size >= 9000) return { msg: "站台已满" };

    let roomId;
    do { roomId = String(randomInt(1000, 10000)); } while (rooms.has(roomId));
    const room = new Room(roomId, user, game, id => definitions.get(id), seatProfile);
    let lastStatus = room.status;
    room.onStateChange = () => {
      const statusChanged = lastStatus !== room.status;
      lastStatus = room.status;
      publish(room, statusChanged);
    };
    room.onNotice = (playerId, message) => notice?.(roomId, room.matchId, playerId, message);
    rooms.set(roomId, room);
    occupy(user.uuid, roomId!);
    if (key) {
      creations.set(key, roomId);
      setTimeout(() => creations.delete(key), 60_000).unref();
    }
    publish(room, true);
    return { success: true, roomId };
  }

  async function command(user: Pick<Passenger, "uuid">, { action, roomId, data = {}, expectedVersion, requestId }: RoomCommand): Promise<CommandResult> {
    if (action === "create") return create(user, data.ruleId, requestId);
    const room = rooms.get(roomId!);
    if (!room) return { msg: "站台已关闭" };
    const occupied = occupancies.get(user.uuid);
    if (action === "addPlayer" && occupied && occupied.roomId !== roomId) return { currentRoomId: occupied.roomId };
    if (action !== "addPlayer" && occupied?.roomId !== roomId) return { msg: "请先进入站台" };
    if (action === "removePlayer") return { success: depart(user.uuid, occupied, "voluntary") };
    if (!operations.has(action)) return { msg: "未知站台操作" };
    if (action === "startGame" && expectedVersion !== room.revision) return { msg: "站台状态已更新，请重新确认后发车" };

    const members = action === "closeRoom" ? room.seats.flatMap(seat => seat ? [seat.uuid] : []) : null;
    const result = action === "startGame"
      ? await room.startGame({ uuid: user.uuid })
      : room.dispatch(action, { ...data, user, uuid: user.uuid });
    if (!result.success) return result;
    if (action === "startGame") return result;
    if (action === "addPlayer" && !occupied) occupy(user.uuid, roomId!);
    if (members) remove(room, members);
    else if (action === "kickPlayer") remove(room, [data.targetUuid!]);
    else if (action !== "addPlayer" || !occupied) publish(room, true);
    return result;
  }

  return {
    command,
    waitForReconnect,
    restore,
    logoutWaitingSession(session: string) {
      for (const [playerId, occupancy] of occupancies) {
        if (occupancy.session === session) depart(playerId, occupancy, "logout");
      }
    },
    close() {
      for (const occupancy of occupancies.values()) clearTimeout(occupancy.timer);
      for (const room of rooms.values()) room.dispose();
      rooms.clear();
      occupancies.clear();
    },
    location(playerId?: string) {
      return occupancies.get(playerId ?? "")?.roomId ?? null;
    },
    passengerUpdated(playerId: string) {
      const roomId = occupancies.get(playerId)?.roomId;
      const room = roomId && rooms.get(roomId);
      if (!room) return false;
      publish(room, true);
      return true;
    },
    publicRooms() {
      return [...rooms.values()].map(room => ({
        roomId: room.roomId,
        roomName: room.roomName,
        ruleId: room.ruleId,
        meta: { name: room.meta.name },
        status: room.status,
        seats: room.viewSeats().map(seat => seat ? { avatar: seat.avatar } : null),
      }));
    },
    view(playerId: string, roomId: string): RoomView | null {
      const room = rooms.get(roomId!);
      if (occupancies.get(playerId)?.roomId !== roomId || !room) return null;
      return {
        ...room.serialize(playerId),
        version: room.revision,
        roomName: room.roomName,
        matchId: room.status === "WAITING" ? null : room.matchId,
      };
    },
    async gameAction(playerId: string, { roomId, matchId, action, data }: GameCommand): Promise<CommandResult> {
      const room = rooms.get(roomId!);
      if (occupancies.get(playerId)?.roomId !== roomId || room?.status !== "PLAYING" || room.matchId !== matchId) return {};
      return room.handleGameAction(playerId, action, data);
    },
    games: () => games.map(game => game.meta),
    game: (id: string) => definitions.get(id)?.meta,
  };
}

export { createRooms };
