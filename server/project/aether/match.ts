import { randomUUID } from "node:crypto";
import type { CommandResult, EnterSettlement, GameScript, MatchEffect, MatchEvent, MatchInput, MatchResult, Seat, SetView } from "../../../contracts/aether";

interface MatchOptions {
  script: GameScript;
  players: Seat[];
  seats: () => (Seat | null)[];
  active: (starting: boolean) => boolean;
  started: () => void;
  changed: () => void;
  settle: (effect: EnterSettlement, players: Seat[]) => void;
  notify: (playerId: string | null, message: string) => void;
}

function createMatch({ script, players, seats, active, started, changed, settle, notify }: MatchOptions) {
  const id = randomUUID();
  const timers = new Map<string, NodeJS.Timeout>();
  const playerIds = new Set(players.map(player => player.uuid));
  const events = new Set(script.events ?? []);
  let state: unknown = null;
  let views: Partial<SetView> = {};
  let version = 0;
  let pending: Promise<unknown> = Promise.resolve();
  let closed = false;

  function cancelTimer(timerId: string) {
    clearTimeout(timers.get(timerId));
    timers.delete(timerId);
  }

  function stopTimers() {
    for (const timerId of timers.keys()) cancelTimer(timerId);
  }

  function apply(effect: MatchEffect) {
    switch (effect.type) {
      case "setView":
        views = effect;
        break;
      case "notify":
        notify(effect.playerId ?? null, effect.message);
        break;
      case "scheduleTimer": {
        cancelTimer(effect.timerId);
        const timer = setTimeout(() => {
          dispatch({ type: "timerFired", timerId: effect.timerId, data: effect.data }, () => {
            if (timers.get(effect.timerId) !== timer) return false;
            timers.delete(effect.timerId);
            return true;
          });
        }, Math.max(0, effect.at - Date.now())).unref();
        timers.set(effect.timerId, timer);
        break;
      }
      case "cancelTimer":
        cancelTimer(effect.timerId);
        break;
      case "enterSettlement":
        stopTimers();
        settle(effect, players);
        break;
    }
  }

  function validate(effect: MatchEffect) {
    switch (effect.type) {
      case "setView":
        return [effect.shared, ...Object.values(effect.players ?? {})]
          .every(view => !view || typeof view.viewKey === "string") &&
          Object.keys(effect.players ?? {}).every(id => playerIds.has(id));
      case "scheduleTimer":
        return typeof effect.timerId === "string" && Number.isSafeInteger(effect.at) &&
          effect.at <= Date.now() + 2_147_483_647;
      case "cancelTimer":
        return typeof effect.timerId === "string";
      case "notify":
        return typeof effect.message === "string" && (!effect.playerId || playerIds.has(effect.playerId));
      case "enterSettlement":
        return Array.isArray(effect.winners) && effect.winners.every(id => playerIds.has(id)) &&
          (effect.ranking ?? []).every(row => playerIds.has(row.playerId) && Number.isSafeInteger(row.rank) && row.rank > 0) &&
          (!effect.view || typeof effect.view.viewKey === "string");
      default:
        return false;
    }
  }

  function dispatch(event: MatchEvent, consumeTimer?: () => boolean): Promise<CommandResult> {
    const starting = event.type === "matchStarted";
    if (!starting && event.type !== "playerAction" && event.type !== "timerFired" && !events.has(event.type)) {
      return Promise.resolve({ success: true });
    }
    const eventId = randomUUID();
    const occurredAt = Date.now();
    const seatSnapshot = seats();
    const scheduled = pending.then(async () => {
      if (closed || !active(starting)) return { success: false, msg: "对局已结束" };
      if (consumeTimer && !consumeTimer()) return { success: true };
      const expectedVersion = version;
      const input: MatchInput = { matchId: id, eventId, version, occurredAt, players, seats: seatSnapshot, state, event };
      const result = await script.handleEvent(JSON.parse(JSON.stringify(input)));
      if (closed || !active(starting) || version !== expectedVersion) return { success: false, msg: "对局状态已更新" };
      if ("error" in result && result.error) return { success: false, msg: result.error };
      const next = JSON.parse(JSON.stringify(result)) as Exclude<MatchResult, { error: string }>;
      const effects = next.effects ?? [];
      if (!Object.hasOwn(next, "state") || !effects.every(validate) ||
          effects.slice(0, -1).some(effect => effect.type === "enterSettlement")) {
        throw new Error("Invalid game result");
      }
      if (starting) started();
      state = next.state;
      version++;
      for (const effect of effects) apply(effect);
      changed();
      return { success: true };
    }).catch(error => {
      console.error("游戏事件处理失败", event.type, error);
      return { success: false, msg: "游戏操作暂时无法处理" };
    });
    pending = scheduled;
    return scheduled;
  }

  return {
    id,
    dispatch,
    hasPlayer: (playerId: string) => playerIds.has(playerId),
    viewFor: (playerId: string | null) => (playerId ? views.players?.[playerId] : undefined) ?? views.shared ?? null,
    close(reason: string, departure?: MatchEvent) {
      if (closed) return;
      closed = true;
      stopTimers();
      for (const event of [departure, { type: "matchClosed", reason } as const]) {
        if (!event || !events.has(event.type)) continue;
        const input = { matchId: id, eventId: randomUUID(), version, occurredAt: Date.now(), players, seats: seats(), state, event };
        Promise.resolve().then(() => script.handleEvent(JSON.parse(JSON.stringify(input))))
          .catch(error => console.error("游戏关闭通知失败", error));
      }
    },
  };
}

export { createMatch };
