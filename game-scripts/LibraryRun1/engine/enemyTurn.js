const { resolveEnemyAction } = require("../rules/enemyPolicies");
const { planAttack, runHooks, settleCombatOutcome } = require("./battleRules");
const { addLog } = require("./common");
const {
  aliveEnemyUnits,
  alivePlayerUnits,
  canEnemyCommand,
  canEnemyTreatAsPlayerTarget,
  canUnitBeTargetedBy,
  findUnit,
  getAllUnits,
  getEnemyActorPool,
  getFriendlySupportUnits,
  hasAnyBuff,
  hasBuff,
  pickByPower,
  pickByPriority,
  sortByPriority,
  sortBySlot,
} = require("./units");
const { advancePendingAction, createPendingAction } = require("./pendingAction");

function buildEnemyAiContext(state) {
  return {
    state,
    findUnit,
    getAllUnits,
    sortBySlot,
    sortByPriority,
    pickByPriority,
    pickByPower,
    hasBuff,
    hasAnyBuff,
    canEnemyCommand,
    canUnitBeTargetedBy,
    canEnemyTreatAsPlayerTarget,
    getEnemyActorPool: () => getEnemyActorPool(state),
    aliveEnemyUnits: () => aliveEnemyUnits(state),
    alivePlayerUnits: () => alivePlayerUnits(state),
    getFriendlySupportUnits,
    planAttack: context => planAttack(state, context),
  };
}

function resolveEnemyOpeningStrike(state) {
  if (!state.battle) {
    return;
  }

  state.battle.pendingEnemyAction = null;

  const result = resolveEnemyAction(state.battle.enemyAi, buildEnemyAiContext(state));

  if (!result.action) {
    addLog(state, "enemy", result.noActionText || "本回合没有敌方行动。", {
      attackerId: null,
      targetUnitId: state.battle.lastPlayerAttackerId || null,
    });
    return;
  }

  const attacker = findUnit(state.battle, result.action.attackerId);
  const defender = findUnit(state.battle, result.action.defenderId);

  state.battle.lastEnemyAttackerId = attacker?.id || null;
  addLog(state, "enemy", result.announceText || `${attacker?.name || "敌方单位"} 锁定 ${defender?.name || "目标"}。`, {
    attackerId: attacker?.id || null,
    targetUnitId: defender?.id || null,
  });

  state.battle.pendingEnemyAction = createPendingAction(state, result.action, "enemy");
}

function executePendingEnemyAction(state, pendingAction) {
  const sequence = advancePendingAction({ findUnit, runHooks, settleCombatOutcome }, state, pendingAction);
  if (sequence) return sequence;

  const attacker = findUnit(state.battle, pendingAction.attackerId);
  const defender = findUnit(state.battle, pendingAction.defenderId);
  if (!(attacker && attacker.alive && defender && defender.alive)) {
    return { completed: true };
  }

  settleCombatOutcome(state, {
    attacker,
    defender,
    source: pendingAction.source || "enemy-open-strike",
    controllerSide: pendingAction.controllerSide || attacker.side,
  });
  return { completed: true };
}

module.exports = { executePendingEnemyAction, resolveEnemyOpeningStrike };
