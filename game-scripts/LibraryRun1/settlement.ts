import type { EnterSettlement, GameView, Seat } from "../../contracts/aether";
import type { LibraryOutcome } from "./engine/vm";

const winnersByOutcome: Record<LibraryOutcome, (players: Seat[]) => string[]> = {
  victory: players => players.map(player => player.uuid),
  defeat: () => [],
};

export function createSettlement(outcome: LibraryOutcome, players: Seat[], view: GameView): EnterSettlement {
  return { type: "enterSettlement", winners: winnersByOutcome[outcome](players), view };
}
