const { clone } = require("../engine/common");

function getStage3Stance(unit) {
  if (!unit) {
    return null;
  }
  if (unit.power >= 0 && unit.power <= 4) {
    return "upright";
  }
  if (unit.power >= 5 && unit.power <= 9) {
    return "reversed";
  }
  return null;
}

function computeStage3StanceSnapshot(unit) {
  if (!(unit?.runtimeState?.stage3Seal || unit?.runtimeState?.stage3Book) || !unit.alive) {
    return null;
  }
  return getStage3Stance(unit);
}

function syncStage3StanceSnapshots(runtime, state) {
  const battle = state?.battle;
  if (!battle) {
    return;
  }
  for (const unit of runtime.getAllUnits(battle)) {
    unit.runtimeState = unit.runtimeState || {};
    const next = computeStage3StanceSnapshot(unit);
    if (next) {
      unit.runtimeState.stage3StanceSnapshot = next;
    } else {
      delete unit.runtimeState.stage3StanceSnapshot;
    }
  }
}

function normalizeStage3LoopBucket(bucket = []) {
  return [...new Set(bucket)]
    .filter(value => Number.isFinite(value) && value >= 0 && value <= 9)
    .sort((a, b) => a - b);
}

function stage3InvertUnit(runtime, state, unit, sourceUnit = null) {
  if (!(unit && unit.alive)) {
    return false;
  }
  if (unit.runtimeState?.stage3InvertImmune) {
    runtime.addLog(state, "hook", `${unit.name} 免疫【真伪逆转】。`, {
      unitId: unit.id,
      sourceUnitId: sourceUnit?.id || null,
    });
    return false;
  }
  const originalPower = unit.power;
  unit.power = 9 - originalPower;
  runtime.addLog(state, "hook", `${unit.name} 触发【真伪逆转】，POWER 变为 ${unit.power}。`, {
    unitId: unit.id,
    sourceUnitId: sourceUnit?.id || null,
  });
  runtime.enforcePowerBounds(state, unit, {
    cause: "stage3-inversion",
    sourceUnitId: sourceUnit?.id || null,
  });
  return true;
}

function triggerStage3CarterOverflow(runtime, state, unit, sourceUnit = null) {
  if (!(unit?.runtimeState?.stage3CarterOverflow && unit.alive && unit.power > 10)) {
    return false;
  }
  runtime.addLog(state, "hook", `${unit.name} 的 POWER 超过 10，回廊失衡，所有单位被一并摧毁。`, {
    unitId: unit.id,
    sourceUnitId: sourceUnit?.id || null,
  });
  for (const current of runtime.getAllUnits(state.battle)) {
    if (current.alive) {
      runtime.destroyUnit(state, current, "stage3-carter-overflow", {
        sourceUnitId: unit.id,
      });
    }
  }
  return true;
}

function clearTurnEffects(_runtime, state) {
  if (!state?.battle?.stageRuntime) {
    return;
  }
  state.battle.stageRuntime.stage3BuffNullifyActive = false;
  state.battle.stageRuntime.stage3BuffNullifySide = null;
  state.battle.stageRuntime.stage3BuffNullifyTurn = null;
}

function addStage3GlobalLoop(state, kind, power) {
  if (!(state?.battle?.stageRuntime && Number.isFinite(power))) {
    return null;
  }
  const stageRuntime = state.battle.stageRuntime;
  const normalizedPower = normalizeStage3LoopBucket([power])[0];
  if (!Number.isFinite(normalizedPower)) {
    return null;
  }

  const key = kind === "destroy" ? "stage3TimeLoopDestroy" : "stage3TimeLoopProtect";
  const next = normalizeStage3LoopBucket([
    ...(stageRuntime[key] || []),
    normalizedPower,
  ]);
  stageRuntime[key] = next;
  return normalizedPower;
}

function maybeResolveStage3Cooperation(runtime, state, resultContext) {
  const battle = state?.battle;
  const stageRuntime = battle?.stageRuntime || {};
  if (!stageRuntime.stage3CooperationEnabled) {
    return;
  }

  const attacker = resultContext?.attacker;
  const defender = resultContext?.defender;
  if (!(attacker && defender && defender.alive)) {
    return;
  }

  const partnerId = attacker.runtimeState?.stage3CoopPartnerId;
  const partner = runtime.findUnit(battle, partnerId);
  if (
    !(
      partner
      && partner.alive
      && partner.runtimeState?.stage3NoAttackTurn !== battle.turn
    )
  ) {
    return;
  }

  const stance = resultContext?.attackerStage3Stance
    || attacker.runtimeState?.stage3LastStance
    || getStage3Stance(attacker);
  if (!stance) {
    return;
  }

  const visited = new Set(resultContext?.coopVisited || []);
  if (visited.has(partner.id)) {
    return;
  }

  const partnerStance = getStage3Stance(partner);
  if (!partnerStance) {
    return;
  }
  const canTrigger = (stance === "upright" && partnerStance === "reversed")
    || (stance === "reversed" && partnerStance === "upright");

  if (!canTrigger) {
    return;
  }

  visited.add(attacker.id);
  visited.add(partner.id);
  runtime.addLog(state, "hook", `${attacker.name} 触发协同攻击，${partner.name} 追击同一目标。`, {
    unitId: attacker.id,
    sourceUnitId: partner.id,
    targetUnitId: defender.id,
  });
  state.battle.pendingEnemyAction = runtime.createPendingAction(state, {
    kind: "stage3-coop",
    attackerId: partner.id,
    defenderId: defender.id,
    source: "stage3-coop",
    controllerSide: runtime.getControlSide(partner),
    coopVisited: [...visited],
  }, "enemy");
}

function applyStage3TimeLoops(runtime, state, fullContext) {
  const stageRuntime = state?.battle?.stageRuntime;
  if (!stageRuntime) {
    return;
  }

  const protect = normalizeStage3LoopBucket(stageRuntime.stage3TimeLoopProtect || []);
  const destroy = normalizeStage3LoopBucket(stageRuntime.stage3TimeLoopDestroy || []);
  if (!protect.length && !destroy.length) {
    return;
  }

  const enemyParticipants = [fullContext.attacker, fullContext.defender]
    .filter((unit) => unit && unit.alive && runtime.getControlSide(unit) === "enemy");
  const hasPowerTrigger = (value) => (
    enemyParticipants.some((unit) => unit.power === value)
  );

  const matchedProtect = protect.filter(hasPowerTrigger);
  const matchedDestroy = destroy.filter(hasPowerTrigger);

  if (matchedProtect.length) {
    fullContext.combatControl.stage3EnemyProtectedValues = matchedProtect;
    runtime.addLog(
      state,
      "hook",
      `【时空闭环-保护】生效：${matchedProtect.map((value) => `POWER ${value}`).join("、")} 对应的敌方单位本场战斗不可被摧毁。`
    );
  }

  if (matchedDestroy.length) {
    fullContext.combatControl.losingSide = "player";
    runtime.addLog(
      state,
      "hook",
      `【时空闭环-摧毁】生效：${matchedDestroy.map((value) => `POWER ${value}`).join("、")} 对应的敌方单位本场战斗必定胜利。`
    );
  }
}

const bookRules = {
  onSummoned(_runtime, state) {
    if (state.battle.stageRuntime?.stage3CooperationEnabled) {
      const enemyUnits = state.battle.enemyUnits
        .filter((current) => current.alive)
        .sort((a, b) => a.slot - b.slot);
      enemyUnits.forEach((current, index) => {
        const previous = enemyUnits[(index - 1 + enemyUnits.length) % enemyUnits.length];
        current.runtimeState = current.runtimeState || {};
        current.runtimeState.stage3CoopPartnerId = previous?.id || null;
      });
    }
  },
  rosterChanged: syncStage3StanceSnapshots,
  combatOpened(runtime, state, { attacker, context }) {
    context.attackerStage3Stance = getStage3Stance(attacker);
    if (runtime.getControlSide(attacker) === "player") {
      attacker.runtimeState = attacker.runtimeState || {};
      attacker.runtimeState.stage3HasAttacked = true;
    }
  },
  beforePowerComparison: applyStage3TimeLoops,
  combatCompared(runtime, state, { attacker }) {
    if (runtime.getControlSide(attacker) === "enemy") {
      const { stageRuntime } = state.battle;
      stageRuntime.stage3EnemyAttackCountThisTurn = (stageRuntime.stage3EnemyAttackCountThisTurn || 0) + 1;
    }
  },
  deferDestruction(runtime, _state, { unit, combatControl }) {
    if (runtime.getControlSide(unit) === "enemy" && combatControl.stage3EnemyProtectedValues?.includes(unit.power)) {
      return "stage3-time-loop-protect-expired";
    }
  },
  afterUnitCombat(runtime, state, result) {
    maybeResolveStage3Cooperation(runtime, state, result);
  },
  beforeDirectPowerChange(runtime, state, { unit, options }) {
    if (unit.runtimeState?.stage3DirectPowerImmune && !options.ignoreDirectPowerImmunity) {
      runtime.addLog(state, "hook", `${unit.name} 免疫了这次直接改写 POWER 的效果。`, {
        unitId: unit.id,
        sourceUnitId: options.sourceUnitId || null,
      });
      return false;
    }
  },
  afterDirectPowerChange(runtime, state, { unit, options }) {
    triggerStage3CarterOverflow(runtime, state, unit, options.sourceUnit || null);
  },
  beforeBuffApplication(runtime, state, { buff, recipient, sourceUnit }) {
    const { stageRuntime, turn } = state.battle;
    if (stageRuntime.stage3BuffNullifyTurn === turn && sourceUnit &&
        runtime.getControlSide(sourceUnit) === stageRuntime.stage3BuffNullifySide) {
      runtime.addLog(state, "hook", `${sourceUnit.name} 对 ${recipient.name} 施加的【${buff.shortLabel}】被本回合无效化。`, {
        unitId: sourceUnit.id,
        targetUnitId: recipient.id,
      });
      return false;
    }
  },
  unitDestructionRecorded(runtime, state, { unit }) {
    if (
      runtime.getControlSide(unit) === "player"
      && unit.id !== "p-robot"
    ) {
      state.battle.stageRuntime = state.battle.stageRuntime || {};
      state.battle.stageRuntime.stage3LastDestroyedFriendlyAbility = runtime.snapshotUnitAbility(unit);
    }
  },
  keepDestroyedUnit(_runtime, state) {
    return state.battle.turn >= 6;
  },
};

function advanceCooperation(runtime, state, pendingAction) {
  const attacker = runtime.findUnit(state.battle, pendingAction.attackerId);
  const defender = runtime.findUnit(state.battle, pendingAction.defenderId);
  if (!(attacker && attacker.alive && defender && defender.alive)) {
    return { completed: true };
  }
  runtime.settleCombatOutcome(state, {
    attacker,
    defender,
    overloadPower: null,
    source: pendingAction.source || "stage3-coop",
    controllerSide: pendingAction.controllerSide || attacker.side,
    coopVisited: clone(pendingAction.coopVisited || []),
  });
  return { completed: true };
}

const bookActions = { "stage3-coop": { advance: advanceCooperation } };

const bookTurnRules = { preparePlayerTurn: clearTurnEffects };

module.exports = { addStage3GlobalLoop, bookActions, bookRules, bookTurnRules, computeStage3StanceSnapshot, getStage3Stance, stage3InvertUnit, syncStage3StanceSnapshots };
