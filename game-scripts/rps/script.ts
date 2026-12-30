import meta from "./meta.json";
import type { GameDefinition, MatchEffect, MatchEvent, MatchInput, MatchResult, RankingEntry, Seat } from "../../contracts/aether";

type Choice = "rock" | "paper" | "scissors";
export interface RoundView {
  phase: "PLAYING" | "REVEAL";
  round: number;
  playerChoices: Record<string, Choice | "WAITING">;
  losers: string[];
  lastRoundResult: string | null;
}

interface RpsState extends Omit<RoundView, "playerChoices"> {
  players: string[];
  playerChoices: Record<string, Choice>;
  eliminated: string[][];
}

const beats: Record<Choice, Choice> = { rock: "scissors", paper: "rock", scissors: "paper" };
const revealMs = 5_000;
const viewKey = meta.id;

function initialState(players: Seat[]): RpsState {
  return { phase: "PLAYING", round: 1, players: players.map(player => player.uuid), playerChoices: {},
    losers: [], eliminated: [], lastRoundResult: null };
}

function activePlayers(state: RpsState) {
  return state.players.filter(id => !state.losers.includes(id));
}

function eliminate(state: RpsState, players: string[]): RpsState {
  if (!players.length) return state;
  return { ...state, losers: [...state.losers, ...players], eliminated: [...state.eliminated, players] };
}

function resolveChoices(state: RpsState, time: number): MatchResult<RpsState> {
  const active = activePlayers(state);
  if (!active.every(id => state.playerChoices[id])) return result(state);
  const choices = [...new Set(active.map(id => state.playerChoices[id]))];
  const winningChoice = choices.length === 2 && choices.find(choice => choices.includes(beats[choice]));
  const losers = winningChoice ? active.filter(id => state.playerChoices[id] !== winningChoice) : [];
  return result({
    ...eliminate(state, losers), phase: "REVEAL",
    lastRoundResult: losers.length ? "分出胜负，落败者离场" : "平局或产生制衡，本轮重开",
  }, { type: "scheduleTimer", timerId: "reveal", at: time + revealMs });
}

function cast(state: RpsState, event: Extract<MatchEvent, { type: "playerAction" }>, time: number): MatchResult<RpsState> {
  const { playerId, action } = event;
  const data = event.data as { choice: Choice; round: number } | undefined;
  if (action !== "cast" || !Object.hasOwn(beats, data?.choice ?? "")) return { error: "请选择有效的手势" };
  if (state.phase !== "PLAYING" || data?.round !== state.round || !activePlayers(state).includes(playerId)) {
    return { error: "当前回合已无法出拳" };
  }
  if (state.playerChoices[playerId]) return { error: "本轮已出拳" };
  return resolveChoices({ ...state, playerChoices: { ...state.playerChoices, [playerId]: data!.choice } }, time);
}

function settlement(state: RpsState): MatchResult<RpsState> {
  const winners = activePlayers(state);
  let rank = 1;
  const ranking: RankingEntry[] = [winners, ...state.eliminated.toReversed()].flatMap(group => {
    const rows = group.map(playerId => ({ playerId, rank }));
    rank += group.length;
    return rows;
  });
  return result(state, { type: "enterSettlement", winners, ranking });
}

function playerLeft(state: RpsState, playerId: string, time: number): MatchResult<RpsState> {
  if (!activePlayers(state).includes(playerId)) return result(state);
  const next = eliminate(state, [playerId]);
  if (activePlayers(next).length < 2) return settlement(next);
  return next.phase === "PLAYING" ? resolveChoices(next, time) : result(next);
}

function nextRound(state: RpsState): MatchResult<RpsState> {
  if (activePlayers(state).length < 2) return settlement(state);
  return result({ ...state, phase: "PLAYING", round: state.round + 1, playerChoices: {},
    lastRoundResult: "新的一轮开始了" });
}

function viewFor(state: RpsState, playerId: string): { viewKey: string; data: RoundView } {
  const playerChoices: RoundView["playerChoices"] = Object.fromEntries(Object.entries(state.playerChoices).map(([id, choice]) =>
    [id, state.phase === "PLAYING" && id !== playerId ? "WAITING" : choice]));
  return { viewKey, data: { phase: state.phase, round: state.round, playerChoices,
    losers: state.losers, lastRoundResult: state.lastRoundResult } };
}

function result(state: RpsState, ...effects: MatchEffect[]): MatchResult<RpsState> {
  const players = Object.fromEntries(state.players.map(id => [id, viewFor(state, id)]));
  return { state, effects: [{ type: "setView", players }, ...effects] };
}

function handleEvent({ event, players, state, occurredAt }: MatchInput<RpsState | null>): MatchResult<RpsState | null> {
  switch (event.type) {
    case "matchStarted": return result(initialState(players));
    case "playerAction": return cast(state!, event, occurredAt);
    case "timerFired": return event.timerId === "reveal" ? nextRound(state!) : { state };
    case "playerLeft": return playerLeft(state!, event.playerId, occurredAt);
    default: return { state };
  }
}

export const game: GameDefinition = {
  meta,
  createScript: () => ({ handleEvent, events: ["playerLeft"] }),
};
