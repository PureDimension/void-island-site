const { isShadow } = require("./shadow");

function canTriggerMemoryCrystal(state, unit) {
  return !!(
    state?.battle
    && state.campaign?.mode === "story"
    && isShadow(unit)
    && unit.alive
  );
}

function getMemoryCrystalCandidates(runtime, state) {
  return (state?.battle?.playerUnits || [])
    .filter((unit) => unit.alive)
    .filter((unit) => !isShadow(unit))
    .filter((unit) => runtime.abilityRoles(unit).includes("memory-fragment"));
}

function triggerMemoryCrystalPrompt(runtime, state, unit, reason, payload = {}) {
  if (!canTriggerMemoryCrystal(state, unit) || state.battle.memoryCrystalPrompt) {
    return false;
  }
  const candidates = getMemoryCrystalCandidates(runtime, state);
  if (!candidates.length) {
    return false;
  }

  const restorePower = (
    reason === "power-out-of-range"
      ? (payload.restorePower ?? unit.runtimeState?.lastPowerBeforeDirectChange)
      : null
  );
  const shadowPower = Number.isFinite(payload.shadowPowerAtTrigger) ? payload.shadowPowerAtTrigger : unit.power;

  if (restorePower != null) {
    unit.power = restorePower;
  }

  state.battle.memoryCrystalPrompt = {
    shadowId: unit.id,
    shadowPower,
    restorePower,
    reason,
    candidateIds: candidates.map((candidate) => candidate.id),
    resumeFlow: payload.resumeFlow || null,
  };
  runtime.addLog(state, "hook", `【记忆结晶】触发：请选择一个友方记忆碎片承担 ${shadowPower} 点代价。`, {
    unitId: unit.id,
  });
  return true;
}

function resolve(runtime, state, data, prompt) {
  const shadow = runtime.findUnit(state.battle, prompt.shadowId);
  const chosen = runtime.findUnit(state.battle, data?.unitId);
  if (
    !shadow
    || !shadow.alive
    || !chosen
    || !chosen.alive
    || !prompt.candidateIds?.includes(chosen.id)
  ) {
    return state;
  }

  runtime.pushHistory(state);
  if (Number.isFinite(prompt.restorePower)) {
    shadow.power = prompt.restorePower;
  }
  shadow.alive = true;
  shadow.destroyedAtTurn = null;
  runtime.refreshUnitPresentation(shadow);
  runtime.addDirectPower(state, chosen, -(prompt.shadowPower || 0), {
    sourceUnit: shadow,
    sourceUnitId: shadow.id,
    ignoreDirectPowerImmunity: true,
  });
  runtime.addLog(state, "hook", `【记忆结晶】发动：${chosen.name} 承担了 ${prompt.shadowPower || 0} 点代价，${shadow.name} 免于被摧毁。`, {
    unitId: shadow.id,
    targetUnitId: chosen.id,
  });
  state.battle.memoryCrystalPrompt = null;
  runtime.enforcePowerBounds(state, chosen, {
    cause: "memory-crystal-cost",
    sourceUnitId: shadow.id,
  });
  if (prompt.resumeFlow?.kind === "after-enemy-confirm") {
    runtime.beginPlayerTurn(state);
  }
  runtime.evaluateBattleState(state, "memory-crystal");
  return state;
}

const memoryCrystal = {
  action: "resolve-memory-crystal",
  read: battle => battle.memoryCrystalPrompt,
  allowedActions: ["undo", "give-up"],
  resolve,
};

const memoryCrystalRules = {
  beforeUnitDestruction(runtime, state, { unit, reason, payload }) {
    return triggerMemoryCrystalPrompt(runtime, state, unit, reason, payload);
  },
};

const memoryChoiceState = { memoryCrystalPrompt: null };

module.exports = { memoryChoiceState, memoryCrystal, memoryCrystalRules };
