const { runEncounterPhase } = require("./encounterRules");
const { runStageBattleEvents, runStageEnemyTurnStartHooks, runStageTurnStartHooks } = require("./battleEvents");
const { clearTurnEndBuffs, ruleApi } = require("./battleRules");
const { evaluateBattleState, checkTurnVictory } = require("./campaign");
const { addLog } = require("./common");
const { resolveEnemyOpeningStrike } = require("./enemyTurn");
const { refreshBattleBuffs } = require("./units");

function preparePlayerTurn(state) {
  clearTurnEndBuffs(state);
  runEncounterPhase(ruleApi, state, "preparePlayerTurn");
  state.battle.status = "PLAYER_TURN";
}

function announcePlayerTurn(state) {
  addLog(state, "system", `第 ${state.battle.turn} 回合开始。`);
  runStageTurnStartHooks(state);
  runStageBattleEvents(state, "turn-start");
}

function beginPlayerTurn(state) {
  preparePlayerTurn(state);
  announcePlayerTurn(state);
  return state;
}

function openEnemyTurn(state, { checkVictoryWhenIdle = false } = {}) {
  state.battle.turn += 1;
  refreshBattleBuffs(state);
  state.battle.status = "ENEMY_OPENING";
  runStageEnemyTurnStartHooks(state);
  resolveEnemyOpeningStrike(state);

  if (state.battle.pendingEnemyAction) {
    state.battle.status = "ENEMY_CONFIRM";
    return state;
  }

  if (evaluateBattleState(state, "enemy-open-strike")) {
    return state;
  }

  if (checkVictoryWhenIdle && checkTurnVictory(state)) return state;
  return beginPlayerTurn(state);
}

module.exports = { announcePlayerTurn, beginPlayerTurn, openEnemyTurn, preparePlayerTurn };
