import type { GameDefinition, GameScript } from "../../contracts/aether";
import { execute, project, setup, type LibraryState } from "./engine/vm";
import meta from "./meta.json";
import { createSettlement } from "./settlement";

function createScript(): GameScript<LibraryState> {
  return {
    handleEvent({ event, players, seats, state }) {
      const previousResult = state?.finalResults;

      let next: LibraryState;
      if (event.type === "matchStarted") next = setup();
      else if (event.type === "playerAction" && state) {
        next = execute(state, { action: event.action, data: event.data, uuid: event.playerId }, seats);
      } else return { error: "图书馆尚未开始" };

      const view = { viewKey: meta.id, data: project(next) };
      if (!previousResult && next.finalResults) {
        const effect = createSettlement(next.finalResults.outcome, players, view);
        return { state: next, effects: [effect] };
      }
      return { state: next, effects: [{ type: "setView", shared: view }] };
    },
  };
}

export const game: GameDefinition = { meta, createScript };
