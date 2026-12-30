import { join } from "node:path";
import type { GameDefinition } from "../../../contracts/aether";
import defaultGameIds from "../../../config/aether-games.json";

export function loadGames(selection?: string): GameDefinition[] {
  const ids: unknown = selection === undefined ? defaultGameIds : JSON.parse(selection);
  if (!Array.isArray(ids) || !ids.every(id => typeof id === "string" && /^[A-Za-z][A-Za-z0-9-]*$/.test(id))
      || new Set(ids).size !== ids.length) {
    throw new Error("AETHER_GAME_LIST 必须是无重复的游戏 ID 数组");
  }

  return ids.map(id => {
    const { game } = require(join(__dirname, "../../../game-scripts", id, "script.js")) as { game?: GameDefinition };
    const meta = game?.meta;
    if (!game || typeof game.createScript !== "function" || !meta || meta.id !== id ||
        typeof meta.name !== "string" || !meta.name.trim() || typeof meta.version !== "string" || !meta.version.trim() ||
        typeof meta.description !== "string" || !Number.isSafeInteger(meta.minPlayers) || !Number.isSafeInteger(meta.maxPlayers) ||
        meta.minPlayers < 1 || meta.maxPlayers < meta.minPlayers || meta.maxPlayers > 12) {
      throw new Error(`游戏 ${id} 缺少有效的脚本或元数据`);
    }
    return game;
  });
}
