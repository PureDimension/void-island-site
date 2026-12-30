const { addLog } = require("./common");
const { decideEncounterRule, runEncounterPhase } = require("./encounterRules");
const { createPendingAction } = require("./pendingAction");
const {
  anyTargetHasBuff,
  areHostile,
  canUnitBeTargetedBy,
  findUnit,
  getAllUnits,
  getControlSide,
  getDisplayConfig,
  getFriendlySupportUnits,
  getUnitDefinitionForUnit,
  hasAnyBuff,
  hasBuff,
  isSameSupportCamp,
  pickByPower,
  pickByPriority,
  removeUnitFromBattle,
  sortByPriority,
  updateUnitPresentation,
  unitRoles,
  abilityRoles,
} = require("./units");
const { createUnitEffects } = require("./unitEffects");

const {
  addDirectPower,
  applyAbilitySnapshotToUnit,
  applyBuff,
  applyDirectPowerChange,
  clearBuff,
  clearTurnEndBuffs,
  copyAbility,
  destroyUnit,
  destroyedCount,
  enforcePowerBounds,
  reviveUnit,
  setEnemyLogicText,
  snapshotUnitAbility,
  summonUnit,
  transferUnitBuffs,
} = createUnitEffects(runHooks, runUnitDecision, () => ruleApi);

function canPlayerTargetEnemy(state, attacker, unit) {
  if (!(attacker && attacker.alive && unit && unit.alive) || attacker.id === unit.id) {
    return false;
  }
  const display = getDisplayConfig(unit);
  if (display.manualTargetable === false) {
    return false;
  }
  const targetRule = getUnitDefinitionForUnit(attacker).manualTargetRule;
  if (typeof targetRule === "function") {
    return !!targetRule(ruleApi, state, {
      self: attacker,
      target: unit,
    });
  }
  if (getUnitDefinitionForUnit(attacker).display?.canTargetFriendly === true) {
    return true;
  }
  return areHostile(attacker, unit) || display.enemyLikeForPlayerTarget === true;
}

function planAttack(state, context) {
  return getUnitDefinitionForUnit(context.attacker).planAttack?.(ruleApi, state, context);
}

function getPreviousCombatAttacker(state) {
  const previousAttacker = state.battle.lastCombatAttackerId
    ? findUnit(state.battle, state.battle.lastCombatAttackerId)
    : null;
  return previousAttacker?.alive ? previousAttacker : null;
}

function getPreviousCombatDefender(state) {
  const previousDefender = state.battle.lastCombatDefenderId
    ? findUnit(state.battle, state.battle.lastCombatDefenderId)
    : null;
  return previousDefender?.alive ? previousDefender : null;
}

function getHookBucket(unit) {
  return getUnitDefinitionForUnit(unit).hooks;
}

const ruleApi = Object.freeze({
  addLog,
  addDirectPower,
  clearBuff,
  applyAbilitySnapshotToUnit,
  anyTargetHasBuff,
  applyBuff,
  applyDirectPowerChange,
  areHostile,
  canUnitBeTargetedBy,
  destroyedCount,
  destroyUnit,
  enforcePowerBounds,
  findUnit,
  getAllUnits,
  getControlSide,
  getFriendlySupportUnits,
  getCombatSeenPower,
  getPreviousCombatAttacker,
  getPreviousCombatDefender,
  hasAnyBuff,
  hasBuff,
  isSameSupportCamp,
  pickByPower,
  pickByPriority,
  sortByPriority,
  copyAbility,
  createPendingAction,
  reviveUnit,
  removeUnitFromBattle,
  summonUnit,
  updateUnitPresentation,
  unitRoles,
  abilityRoles,
  setEnemyLogicText,
  snapshotUnitAbility,
});

function runHooks(hookName, state, payload, units = null) {
  const runtime = ruleApi;
  let sourcePool = units || getAllUnits(state.battle);

  if (!units && hookName === "afterCombat") {
    const participantIds = new Set([
      payload?.attacker?.id,
      payload?.defender?.id,
    ].filter(Boolean));
    sourcePool = sourcePool.filter((unit) => unit.alive || participantIds.has(unit.id));
  } else if (!units && hookName === "beforeCombat") {
    const participantIds = new Set([
      payload?.attacker?.id,
      payload?.defender?.id,
    ].filter(Boolean));
    const participants = [payload?.attacker, payload?.defender]
      .filter((unit) => unit && unit.alive);
    const others = sourcePool
      .filter((unit) => unit.alive)
      .filter((unit) => !participantIds.has(unit.id));
    sourcePool = [...participants, ...sortByPriority(others)];
  } else if (!units) {
    sourcePool = sourcePool.filter((unit) => unit.alive);
  }

  const pool = sortByPriority(sourcePool);
  for (const unit of pool) {
    const hooks = getHookBucket(unit)[hookName] || [];
    for (const hook of hooks) {
      hook(runtime, state, { ...payload, self: unit });
    }
  }
}

function getCombatSeenPower(unit, context) {
  if (!unit) {
    return 0;
  }
  const fixed = unit?.runtimeState?.selfPowerFixed;
  if (Number.isFinite(fixed)) {
    return fixed;
  }
  return unit.power;
}

function getCombatPower(unit, state, context) {
  let currentPower = getCombatSeenPower(unit, context);
  const runtime = ruleApi;
  const hooks = getHookBucket(unit).modifyCombatPower || [];
  for (const hook of hooks) {
    currentPower = hook(runtime, state, { ...context, self: unit, currentPower });
  }
  return currentPower;
}

function runUnitDecision(hookName, state, context) {
  for (const unit of sortByPriority(getAllUnits(state.battle).filter(unit => unit.alive))) {
    const hooks = getHookBucket(unit)[hookName] || [];
    for (const hook of hooks) {
      if (hook(ruleApi, state, { ...context, self: unit })) return true;
    }
  }
  return false;
}

function getCombatPreviewBonus(unit, state) {
  let bonus = 0;
  const runtime = ruleApi;
  const hooks = getHookBucket(unit).previewCombatBonus || [];
  for (const hook of hooks) {
    bonus += hook(runtime, state, { self: unit }) || 0;
  }
  return bonus;
}

function buildCombatPreview(state) {
  const result = {};
  if (!state?.battle) {
    return result;
  }

  for (const unit of getAllUnits(state.battle)) {
    result[unit.id] = {
      bonus: getCombatPreviewBonus(unit, state),
    };
  }
  return result;
}

function settleCombatOutcome(state, context) {
  const attacker = context.attacker;
  const defender = context.defender;
  if (!(attacker && defender && attacker.alive && defender.alive)) {
    return null;
  }

  const previousAttacker = getPreviousCombatAttacker(state);
  const previousDefender = getPreviousCombatDefender(state);

  attacker.combat.battlesFought += 1;
  defender.combat.battlesFought += 1;
  attacker.combat.lastBattleUnitId = defender.id;
  defender.combat.lastBattleUnitId = attacker.id;
  const fullContext = {
    ...context,
    attacker,
    defender,
    previousAttacker,
    previousDefender,
    combatControl: {
      skipResolution: false,
    },
  };

  runEncounterPhase(ruleApi, state, "combatOpened", { attacker, context: fullContext });
  runHooks("beforeCombat", state, fullContext);
  runEncounterPhase(ruleApi, state, "beforePowerComparison", fullContext);

  const attackerPower = attacker.alive ? getCombatPower(attacker, state, fullContext) : attacker.power;
  const defenderPower = defender.alive ? getCombatPower(defender, state, fullContext) : defender.power;

  addLog(state, "combat", `${attacker.name} 攻击 ${defender.name}。`, {
    attackerId: attacker.id,
    defenderId: defender.id,
    attackerPower,
    defenderPower,
    source: context.source || null,
  });

  let attackerDestroyed = !attacker.alive;
  let defenderDestroyed = !defender.alive;

  if (fullContext.combatControl.skipResolution) {
    attackerDestroyed = !attacker.alive;
    defenderDestroyed = !defender.alive;
  } else if (fullContext.combatControl.losingSide) {
    attackerDestroyed = getControlSide(attacker) === fullContext.combatControl.losingSide;
    defenderDestroyed = getControlSide(defender) === fullContext.combatControl.losingSide;
  } else if (attacker.alive && defender.alive) {
    if (attackerPower === defenderPower) {
      attackerDestroyed = true;
      defenderDestroyed = true;
    } else if (attackerPower > defenderPower) {
      defenderDestroyed = true;
    } else {
      attackerDestroyed = true;
    }
  }

  runEncounterPhase(ruleApi, state, "combatCompared", fullContext);

  if (fullContext.combatControl.reverseOutcome) {
    const nextAttackerDestroyed = defenderDestroyed;
    const nextDefenderDestroyed = attackerDestroyed;
    attackerDestroyed = nextAttackerDestroyed;
    defenderDestroyed = nextDefenderDestroyed;
  }

  if (attackerDestroyed && attacker.alive && runUnitDecision("preventCombatDestruction", state, { ...fullContext, threatenedUnit: attacker })) {
    attackerDestroyed = false;
  }
  if (defenderDestroyed && defender.alive && runUnitDecision("preventCombatDestruction", state, { ...fullContext, threatenedUnit: defender })) {
    defenderDestroyed = false;
  }
  const deferred = [];
  function deferDestruction(unit, destroyed) {
    if (!destroyed) return false;
    const reason = decideEncounterRule(ruleApi, state, "deferDestruction", {
      unit, combatControl: fullContext.combatControl,
    });
    if (reason) deferred.push({ unitId: unit.id, reason });
    return !!reason;
  }
  if (deferDestruction(attacker, attackerDestroyed)) attackerDestroyed = false;
  if (deferDestruction(defender, defenderDestroyed)) defenderDestroyed = false;

  if (attackerDestroyed && attacker.alive) {
    destroyUnit(state, attacker, "combat", { ...fullContext, opponent: defender });
  }
  if (defenderDestroyed && defender.alive) {
    destroyUnit(state, defender, "combat", { ...fullContext, opponent: attacker });
  }

  if (!attacker.alive && defender.alive) {
    defender.combat.kills += 1;
  }
  if (!defender.alive && attacker.alive) {
    attacker.combat.kills += 1;
  }

  const resultContext = {
    ...fullContext,
    attackerPower,
    defenderPower,
    attackerDestroyed,
    defenderDestroyed,
  };

  state.battle.lastCombatAttackerId = attacker.id;
  state.battle.lastCombatDefenderId = defender.id;
  runHooks("afterCombat", state, resultContext);
  runHooks("afterCombatResolved", state, resultContext, getAllUnits(state.battle));
  runEncounterPhase(ruleApi, state, "afterUnitCombat", resultContext);

  for (const { unitId, reason } of deferred) {
    const unit = findUnit(state.battle, unitId);
    if (unit?.alive) destroyUnit(state, unit, reason, { attacker, defender });
  }

  for (const unit of getAllUnits(state.battle)) {
    if (unit.alive) {
      enforcePowerBounds(state, unit, { cause: "post-combat-check" });
    }
  }

  return resultContext;
}

module.exports = {
  addDirectPower,
  applyDirectPowerChange,
  canPlayerTargetEnemy,
  clearTurnEndBuffs,
  ruleApi,
  planAttack,
  enforcePowerBounds,
  buildCombatPreview,
  runHooks,
  settleCombatOutcome,
  transferUnitBuffs,
};
