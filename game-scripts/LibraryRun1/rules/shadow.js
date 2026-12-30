const shadowId = "p-robot";

function isShadow(unit) {
  return unit?.id === shadowId;
}

function shadowDefeat(runtime, state) {
  return runtime.findUnit(state.battle, shadowId)?.alive ? undefined : "影子已被摧毁。";
}

function getShadowAbilityUseCount(state) {
  return Number(state?.campaign?.shadowAbilityUseCount || 0);
}

function syncShadowAbilityUseCount(state) {
  if (state?.battle?.stageRuntime) {
    state.battle.stageRuntime.shadowAbilityUseCount = getShadowAbilityUseCount(state);
  }
}

const shadowRules = {
  checkDefeat: shadowDefeat,
  battleCreated(_runtime, state) {
    syncShadowAbilityUseCount(state);
  },
  validateAttack(runtime, state, { attacker }) {
    if (!isShadow(attacker) && state.battle.pendingTurnEffects.overloadPower !== null) {
      runtime.addLog(state, "skill", "显现只能由影子在本回合作为攻击者时使用。");
      return false;
    }
  },
  prepareAttack(runtime, state, combat) {
    const { attacker } = combat;
    const overloadPower = isShadow(attacker) ? state.battle.pendingTurnEffects.overloadPower : null;
    combat.overloadPower = overloadPower;
    if (overloadPower !== null) {
      state.campaign.overloadUsed = true;
      runtime.addLog(state, "skill", `影子显现，本次战斗 POWER 视为 ${overloadPower}。`, {
        unitId: attacker.id,
        power: overloadPower,
      });
    }
  },
  afterPlayerAttack(_runtime, state) {
    state.battle.pendingTurnEffects.overloadPower = null;
  },
};

const advancedShadowRules = {
  skillCost(_runtime, state, { caster }) {
    if (state.campaign.mode === "story" && isShadow(caster)) return getShadowAbilityUseCount(state);
  },
};

const shadowCampaignState = { overloadUsed: false, shadowAbilityUseCount: 0 };
const shadowTurnState = { overloadPower: null };

module.exports = { shadowCampaignState, shadowTurnState, advancedShadowRules, getShadowAbilityUseCount, isShadow, shadowId, shadowRules, syncShadowAbilityUseCount };
