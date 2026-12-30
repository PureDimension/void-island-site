import type { LobbySnapshot, PublicPassenger, RoomSummary } from "../../../contracts/aether";

function createLobby({ online, publicPassenger, rooms, publish }: {
  online: () => string[];
  publicPassenger: (id: string) => PublicPassenger | undefined;
  rooms: { location: (id: string) => string | null; publicRooms: () => RoomSummary[] };
  publish: (snapshot: LobbySnapshot) => void;
}) {
  let current: LobbySnapshot | undefined;
  let previous: string | undefined;
  let version = 0;

  function snapshot() {
    const players = online().map(playerId => ({
      ...publicPassenger(playerId),
      roomId: rooms.location(playerId),
    }));
    const data = { players, rooms: rooms.publicRooms() };
    const encoded = JSON.stringify(data);
    if (encoded !== previous) {
      previous = encoded;
      current = { ...data, version: ++version };
      return current;
    }
  }

  return {
    read: () => snapshot() ?? current,
    changed() {
      const latest = snapshot();
      if (latest) publish(latest);
    },
  };
}

export { createLobby };
