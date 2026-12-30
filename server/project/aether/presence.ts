import type { DisconnectReason } from "../../../contracts/aether";

const disconnectGraceMs = 10_000;

interface PresencePlayer {
  connections: Map<string, string>;
  visible?: boolean;
  timer?: NodeJS.Timeout | null;
  lastSession?: string | null;
}

function createPresence({ changed, disconnected, graceMs = disconnectGraceMs }: {
  changed: () => void;
  disconnected: (playerId: string, session: string, reason: DisconnectReason) => void;
  graceMs?: number;
}) {
  const players = new Map<string, PresencePlayer>();

  function leave(playerId: string, player: PresencePlayer) {
    clearTimeout(player.timer ?? undefined);
    players.delete(playerId);
    changed();
  }

  function wait(playerId: string, player: PresencePlayer, session: string, reason: DisconnectReason) {
    player.lastSession = session;
    player.timer = setTimeout(() => leave(playerId, player), graceMs).unref();
    disconnected(playerId, session, reason);
  }

  return {
    connect(playerId: string, connectionId: string, session: string) {
      const player: PresencePlayer = players.get(playerId) ?? { connections: new Map() };
      clearTimeout(player.timer ?? undefined);
      player.timer = null;
      player.lastSession = null;
      player.visible = true;
      player.connections.set(connectionId, session);
      players.set(playerId, player);
      changed();
    },
    disconnect(playerId: string, connectionId: string) {
      const player = players.get(playerId);
      if (!player) return;
      const session = player.connections.get(connectionId);
      if (!session) return;
      player.connections.delete(connectionId);
      if (!player.connections.size) wait(playerId, player, session, "disconnect");
    },
    revoke(session: string, reason: Exclude<DisconnectReason, "disconnect">) {
      for (const [playerId, player] of players) {
        let affected = player.lastSession === session;
        for (const [id, current] of player.connections) {
          if (current !== session) continue;
          player.connections.delete(id);
          affected = true;
        }
        if (!affected || player.connections.size) continue;

        if (reason === "logout") {
          if (!player.timer) disconnected(playerId, session, reason);
          leave(playerId, player);
        } else {
          player.visible = false;
          if (!player.timer) wait(playerId, player, session, reason);
          changed();
        }
      }
    },
    online() {
      return [...players].filter(([, player]) => player.visible).map(([playerId]) => playerId);
    },
    close() {
      for (const player of players.values()) clearTimeout(player.timer ?? undefined);
      players.clear();
    },
  };
}

export { createPresence };
