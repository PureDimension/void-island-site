import type { Seat } from "../../../contracts/aether";
import { buildCombatPreview } from "./battleRules";
import { setup as initCampaign } from "./campaign";
import { attack, confirmEnemy } from "./combatActions";
import { clone } from "./common";
import { resolveChoice } from "./choices";
import { pendingChoice } from "./encounterRules";
import { currentGuideStep } from "./guide";
import { giveUp, guideUndo, nextBattleEvent, nextGuide, revealTip, undo } from "./playerActions";
import { skillCommands } from "../rules/shadowSkills";
import { nextStory, selectMode } from "./storyActions";
import { refreshBattleBuffs } from "./units";

export type LibraryOutcome = "victory" | "defeat";

export interface LibraryState {
  phase: string;
  battle: {
    eventState?: { active?: unknown };
  } | null;
  finalResults: { outcome: LibraryOutcome } | null;
}

interface PlayerInstruction {
  action: string;
  data: unknown;
  uuid: string;
}

type Instruction = (state: LibraryState, data: unknown) => LibraryState;

const instructions = new Map<string, Instruction>([
  ...skillCommands,
  ["next-story", nextStory],
  ["select-mode", selectMode],
  ["confirm-enemy", confirmEnemy],
  ["attack", attack],
  ["next-battle-event", nextBattleEvent],
  ["give-up", giveUp],
  ["undo", undo],
  ["reveal-tip", revealTip],
  ["guide-undo", guideUndo],
  ["next-guide", nextGuide],
]);

export function setup(): LibraryState {
  return initCampaign();
}

export function execute(state: LibraryState, { action, data, uuid }: PlayerInstruction, seats: (Seat | null)[]): LibraryState {
  if (!seats.some(player => player?.uuid === uuid)) return state;

  if (state.phase === "BATTLE") refreshBattleBuffs(state);
  if (state.finalResults) return state;

  const choice = pendingChoice(state);
  if (choice?.rule.action === action) return resolveChoice(state, choice, data);
  if (choice && !choice.rule.allowedActions.includes(action)) return state;
  if (state.phase === "BATTLE" && state.battle?.eventState?.active && action !== "next-battle-event") return state;

  return instructions.get(action)?.(state, data) ?? state;
}

export function project(fullState: LibraryState): unknown {
  const view = clone(fullState);
  if (fullState.battle) {
    view.battle.combatPreview = buildCombatPreview(fullState);
    view.battle.currentGuideStep = currentGuideStep(fullState);
  }
  return view;
}
