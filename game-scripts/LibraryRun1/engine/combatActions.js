const {
  canPlayerTargetEnemy,
  planAttack,
  ruleApi,
  settleCombatOutcome,
} = require("./battleRules");
const { evaluateBattleState, checkTurnVictory } = require("./campaign");
const { resumeChoiceAfter } = require("./choices");
const { decideEncounterRule, runEncounterPhase, pendingChoice } = require("./encounterRules");
const { clone } = require("./common");
const { executePendingEnemyAction } = require("./enemyTurn");
const { advanceGuide, currentGuideStep } = require("./guide");
const { makeHistorySnapshot, pushHistory } = require("./history");
const { beginPlayerTurn, openEnemyTurn } = require("./turn");
const {
  canPlayerCommand,
  findUnit,
  recordsPlayerAttack,
} = require("./units");
const { createPendingAction } = require("./pendingAction");

function confirmEnemy(state) {
  if (state.phase !== "BATTLE" || !state.battle || !state.battle.pendingEnemyAction) {
    return state;
  }

  pushHistory(state);

  const pendingAction = clone(state.battle.pendingEnemyAction);
  state.battle.pendingEnemyAction = null;

  executePendingEnemyAction(state, pendingAction);

  if (resumeChoiceAfter(state, "after-enemy-confirm")) return state;

  if (state.battle.pendingEnemyAction) {
    state.battle.status = "ENEMY_CONFIRM";
    return state;
  }

  const step = currentGuideStep(state);
  if (step?.mode === "confirm") {
    advanceGuide(state);
  }

  if (pendingAction.sequenceOwner === "player") {
    runEncounterPhase(ruleApi, state, "afterPlayerAttack");

    if (evaluateBattleState(state, pendingAction.source || "player-attack")) {
      return state;
    }

    return openEnemyTurn(state, { checkVictoryWhenIdle: true });
  }

  if (evaluateBattleState(state, pendingAction.source || "enemy-open-strike")) {
    return state;
  }

  if (checkTurnVictory(state)) {
    return state;
  }

  return beginPlayerTurn(state);
}

function attack(state, data) {
  if (state.phase !== "BATTLE" || state.battle.status !== "PLAYER_TURN") {
    return state;
  }

  const attacker = findUnit(state.battle, data?.attackerId);
  const defender = findUnit(state.battle, data?.targetId);

  if (!canPlayerCommand(attacker) || !canPlayerTargetEnemy(state, attacker, defender)) {
    return state;
  }

  if (decideEncounterRule(ruleApi, state, "validateAttack", { attacker, defender }) === false) return state;

  pushHistory(state);
  if (decideEncounterRule(ruleApi, state, "checkpointAttack")) {
    state.battle.guide.checkpoint = makeHistorySnapshot(state);
  }

  state.pendingDefeat = null;
  state.battle.status = "RESOLVING";

  if (recordsPlayerAttack(attacker)) state.battle.lastPlayerAttackerId = attacker.id;

  const combat = { attacker, defender, source: "player-attack", controllerSide: "player" };
  runEncounterPhase(ruleApi, state, "prepareAttack", combat);
  const planned = planAttack(state, combat);
  if (planned) state.battle.pendingEnemyAction = createPendingAction(state, planned, "player");
  else settleCombatOutcome(state, combat);

  if (pendingChoice(state)) {
    state.battle.status = "PLAYER_TURN";
    return state;
  }

  runEncounterPhase(ruleApi, state, "afterPlayerAttack");

  const step = currentGuideStep(state);
  if (step?.mode === "attack") {
    advanceGuide(state);
  }

  if (state.battle.pendingEnemyAction) {
    state.battle.status = "ENEMY_CONFIRM";
    return state;
  }

  if (evaluateBattleState(state, "player-attack")) {
    return state;
  }

  return openEnemyTurn(state);
}

module.exports = { attack, confirmEnemy };
