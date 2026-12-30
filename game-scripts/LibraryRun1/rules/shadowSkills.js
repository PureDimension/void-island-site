const { addLog } = require("../engine/common");
const { announcePlayerTurn, preparePlayerTurn } = require("../engine/turn");
const {
  applyDirectPowerChange,
  enforcePowerBounds,
  ruleApi,
  transferUnitBuffs,
} = require("../engine/battleRules");
const { getShadowAbilityUseCount, isShadow, shadowId, syncShadowAbilityUseCount } = require("./shadow");
const { evaluateBattleState } = require("../engine/campaign");
const { pushHistory } = require("../engine/history");
const { decideEncounterRule, pendingChoice } = require("../engine/encounterRules");
const { canSkipEnemyAction } = require("../engine/pendingAction");
const {
  canPlayerCommand,
  findUnit,
  getControlSide,
  getUnitDefinitionForUnit,
} = require("../engine/units");

function getUnitActiveSkill(unit, skillKey) {
  return getUnitDefinitionForUnit(unit).activeSkills?.find((skill) => skill.key === skillKey) || null;
}

function hasUsedActiveSkill(state, skillKey) {
  return !!state?.battle?.activeSkillUsage?.[skillKey];
}

function recordSkillUse(state, caster, skill) {
  if (skill.oncePerStage) {
    state.battle.activeSkillUsage[skill.key] = true;
  }
  if (isShadow(caster) && state.campaign.mode === "story") {
    state.campaign.shadowAbilityUseCount = getShadowAbilityUseCount(state) + 1;
    syncShadowAbilityUseCount(state);
  }
}

function payShadowSkillCost(state, caster) {
  const shadowCost = decideEncounterRule(ruleApi, state, "skillCost", { caster }) ?? 0;

  if (shadowCost > 0) {
    applyDirectPowerChange(state, caster, caster.power - shadowCost, {
      sourceUnit: caster,
      sourceUnitId: caster.id,
    });
    addLog(state, "hook", `${caster.name} 发动前支付了 ${shadowCost} 点 POWER。`, {
      unitId: caster.id,
      amount: shadowCost,
    });
    enforcePowerBounds(state, caster, { cause: "shadow-ability-cost", sourceUnitId: caster.id });
    if (pendingChoice(state)) {
      return false;
    }
    if (evaluateBattleState(state, "shadow-ability-cost")) {
      return false;
    }
  }
  return true;
}

function spaceReorg(state, data) {
  if (state.phase !== "BATTLE" || state.battle.status !== "PLAYER_TURN" || state.battle.pendingEnemyAction) {
    return state;
  }

  if (data?.stageId !== undefined && (data.stageId !== state.battle.stageId || data.turn !== state.battle.turn)) {
    return state;
  }

  const caster = findUnit(state.battle, data?.casterId);
  const source = findUnit(state.battle, data?.sourceId);
  const target = findUnit(state.battle, data?.targetId);
  const amount = Number(data?.amount);
  const skill = getUnitActiveSkill(caster, "space-reorg");

  if (!skill || (skill.oncePerStage && hasUsedActiveSkill(state, skill.key))) {
    return state;
  }

  if (
    !canPlayerCommand(caster)
    || !source?.alive
    || !target?.alive
    || source.id === target.id
    || getControlSide(source) !== "player"
  ) {
    return state;
  }

  const maxTransfer = Math.max(0, source.power);
  if (!Number.isInteger(amount) || amount < 0 || amount > maxTransfer) {
    return state;
  }

  pushHistory(state);

  if (!payShadowSkillCost(state, caster)) return state;

  applyDirectPowerChange(state, source, source.power - amount, {
    sourceUnit: caster,
    sourceUnitId: caster.id,
  });
  applyDirectPowerChange(state, target, target.power + amount, {
    sourceUnit: caster,
    sourceUnitId: caster.id,
  });
  transferUnitBuffs(state, source, target, caster);
  recordSkillUse(state, caster, skill);

  addLog(state, "skill", `${caster.name} 发动【${skill.label}】。`, {
    unitId: caster.id,
    sourceUnitId: source.id,
    targetUnitId: target.id,
    amount,
  });
  addLog(state, "hook", `${source.name} 向 ${target.name} 转移了 ${amount} 点 POWER。`, {
    unitId: source.id,
    targetUnitId: target.id,
    amount,
  });

  enforcePowerBounds(state, source, { cause: "space-reorg", sourceUnitId: caster.id });
  enforcePowerBounds(state, target, { cause: "space-reorg", sourceUnitId: caster.id });
  evaluateBattleState(state, "space-reorg");
  return state;
}

function timeElapse(state, data) {
  const pendingAction = state?.battle?.pendingEnemyAction;
  const isSkippableEnemyConfirm = !!(
    state.phase === "BATTLE"
    && state.battle.status === "ENEMY_CONFIRM"
    && canSkipEnemyAction(pendingAction)
  );

  if (!isSkippableEnemyConfirm) {
    return state;
  }

  if (data?.actionKey !== undefined && data.actionKey !== pendingAction.key) {
    return state;
  }

  const caster = findUnit(state.battle, data?.casterId);
  const skill = getUnitActiveSkill(caster, "time-elapse");

  if (!skill || !canPlayerCommand(caster) || !caster?.alive || (skill.oncePerStage && hasUsedActiveSkill(state, skill.key))) {
    return state;
  }

  pushHistory(state);
  if (!payShadowSkillCost(state, caster)) return state;

  addLog(state, "skill", `${caster.name} 发动【${skill.label}】。`, {
    unitId: caster.id,
  });
  recordSkillUse(state, caster, skill);

  const skippedAttackerId = pendingAction.attackerId || null;
  state.battle.stageRuntime = state.battle.stageRuntime || {};
  state.battle.stageRuntime.timeElapseSkippedUnitId = skippedAttackerId;
  state.battle.pendingEnemyAction = null;

  if (skippedAttackerId) {
    const skippedUnit = findUnit(state.battle, skippedAttackerId);
    addLog(state, "hook", `时间流逝跳过了 ${skippedUnit?.name || "该单位"} 的本轮行动。`, {
      unitId: skippedAttackerId,
      sourceUnitId: caster.id,
    });
  }

  preparePlayerTurn(state);

  if (evaluateBattleState(state, "time-elapse")) {
    return state;
  }

  announcePlayerTurn(state);
  return state;
}

function setOverload(state, data) {
  if (state.phase !== "BATTLE" || state.battle.status !== "PLAYER_TURN") {
    return state;
  }

  const power = Number(data?.power);
  if (state.campaign.overloadUsed) {
    return state;
  }

  if (data?.power === null) {
    if (state.battle.pendingTurnEffects.overloadPower === null) {
      return state;
    }
    pushHistory(state);
    state.battle.pendingTurnEffects.overloadPower = null;
    return state;
  }

  if (Number.isNaN(power) || power < 1 || power > 9) {
    return state;
  }

  pushHistory(state);
  state.battle.pendingTurnEffects.overloadPower = power;
  addLog(state, "skill", `影子准备显现至 ${power}。`, {
    unitId: shadowId,
    power,
  });
  return state;
}

/** @type {Array<[string, (state: import('../engine/vm').LibraryState, data: unknown) => import('../engine/vm').LibraryState]>} */
const skillCommands = [
  ["space-reorg", spaceReorg],
  ["time-elapse", timeElapse],
  ["set-overload", setOverload],
];

module.exports = { skillCommands };
