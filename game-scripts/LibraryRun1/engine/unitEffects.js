const { buffEffects } = require("../rules/buffEffects");
const { BUFF_CATALOG } = require("../data/buffs");
const { getUnitDefinition } = require("../data/units/catalog");
const { addLog, clone } = require("./common");
const { decideEncounterRule, runEncounterPhase } = require("./encounterRules");
const {
  createBuffState,
  findUnit,
  getAllUnits,
  getControlSide,
  getUnitDefinitionForUnit,
  hasBuff,
  instantiateLineup,
  moveUnitToSide,
  refreshUnitPresentation,
  removeUnitFromBattle,
  refreshUnitBuffs,
} = require("./units");

function createUnitEffects(runHooks, runUnitDecision, getRuntime) {
  function setEnemyLogicText(state, lines) {
    if (!state?.battle) {
      return;
    }
    state.battle.enemyLogicText = clone(lines || []);
  }

  function summonUnit(state, entry) {
    if (!(state?.battle && entry?.id && entry?.template && entry?.side)) {
      return null;
    }

    const existing = findUnit(state.battle, entry.id);
    if (existing) {
      if (!existing.alive) {
        reviveUnit(state, existing, "stage-event", null, entry.side);
      }
      return existing;
    }

    const [unit] = instantiateLineup(state, state.battle.stageId, [entry]);
    if (!unit) {
      return null;
    }

    if (entry.side === "player") {
      state.battle.playerUnits.push(unit);
      state.battle.playerUnits.sort((a, b) => a.slot - b.slot);
    } else {
      state.battle.enemyUnits.push(unit);
      state.battle.enemyUnits.sort((a, b) => a.slot - b.slot);
    }

    runEncounterPhase(getRuntime(), state, "onSummoned", { unit });

    addLog(state, "hook", `${unit.name} 被召唤到战场。`, {
      unitId: unit.id,
      source: "stage-event",
    });
    runEncounterPhase(getRuntime(), state, "rosterChanged");
    return unit;
  }

  function applyDirectPowerChange(state, unit, nextPower, options = {}) {
    if (!(unit && unit.alive) || !Number.isFinite(nextPower)) {
      return false;
    }
    if (decideEncounterRule(getRuntime(), state, "beforeDirectPowerChange", { unit, nextPower, options }) === false) return false;
    unit.runtimeState = unit.runtimeState || {};
    unit.runtimeState.lastPowerBeforeDirectChange = unit.power;
    unit.power = nextPower;
    runEncounterPhase(getRuntime(), state, "afterDirectPowerChange", { unit, options });
    return true;
  }

  function addDirectPower(state, unit, delta, options = {}) {
    return applyDirectPowerChange(state, unit, unit.power + delta, options);
  }

  function destroyedCount(state) {
    return state.battle.destroyedUnitIds.length;
  }

  function recordDestroyedUnit(state, unit) {
    if (!state.battle.destroyedUnitIds.includes(unit.id)) {
      state.battle.destroyedUnitIds.push(unit.id);
    }
  }

  function applyBuff(state, buffKey, recipient, sourceUnit) {
    if (!recipient || !recipient.alive) {
      return false;
    }

    const buff = BUFF_CATALOG[buffKey];
    if (!buff) {
      return false;
    }

    if (decideEncounterRule(getRuntime(), state, "beforeBuffApplication", { buff, recipient, sourceUnit }) === false) return false;

    const currentValue = recipient.buffs[buffKey] || 0;
    if (!buff.stackable && currentValue > 0) {
      return false;
    }

    const effect = buffEffects[buffKey];
    if (effect?.exclusive) {
      for (const unit of getAllUnits(state.battle)) {
        if (unit.id === recipient.id || !hasBuff(unit, buffKey)) {
          continue;
        }
        clearBuff(state, buffKey, unit, {
          text: `${unit.name} 身上的【${buff.shortLabel}】被新的【${buff.shortLabel}】替换。`,
        });
      }
    }

    recipient.buffs[buffKey] = buff.stackable ? currentValue + 1 : 1;

    if (effect?.applied?.(getRuntime(), state, { buff, recipient, sourceUnit })) return true;

    addLog(state, "hook", `${recipient.name} 获得【${buff.shortLabel}】。`, {
      unitId: recipient.id,
      sourceUnitId: sourceUnit?.id || null,
    });
    return true;
  }

  function clearBuff(state, buffKey, unit, options = {}) {
    if (!unit?.buffs || !unit.buffs[buffKey]) {
      return false;
    }
    unit.buffs[buffKey] = 0;
    buffEffects[buffKey]?.removed?.(unit);
    if (!options.silent) {
      const buff = BUFF_CATALOG[buffKey];
      addLog(state, "hook", options.text || `${unit.name} 身上的【${buff.shortLabel}】消失。`, {
        unitId: unit.id,
      });
    }
    return true;
  }

  function transferUnitBuffs(state, source, target, caster = null) {
    if (!(source && target && source.alive && target.alive) || source.id === target.id) {
      return;
    }

    for (const buff of Object.values(BUFF_CATALOG)) {
      const count = source.buffs?.[buff.key] || 0;
      if (count <= 0) {
        continue;
      }

      const transferred = buffEffects[buff.key]?.transferred?.(getRuntime(), state, {
        buff, source, target, caster, count,
      });
      if (!transferred) clearBuff(state, buff.key, source, { silent: true });

      if (!buff.stackable) {
        if (!hasBuff(target, buff.key)) {
          applyBuff(state, buff.key, target, caster || source);
        }
        continue;
      }

      for (let index = 0; index < count; index += 1) {
        applyBuff(state, buff.key, target, caster || source);
      }
    }
  }

  function snapshotUnitAbility(unit) {
    if (!unit) {
      return null;
    }
    return {
      abilityCode: unit.abilityCode,
      descriptionOverride: unit.descriptionOverride || null,
      tagsOverride: clone(unit.tagsOverride || unit.tags || []),
      name: unit.name,
      runtimeState: clone(unit.runtimeState || {}),
    };
  }

  function applyAbilitySnapshotToUnit(unit, snapshot) {
    if (!(unit && snapshot?.abilityCode)) {
      return false;
    }
    unit.abilityCode = snapshot.abilityCode;
    unit.code = snapshot.abilityCode;
    unit.descriptionOverride = snapshot.descriptionOverride || null;
    unit.tagsOverride = clone(snapshot.tagsOverride || null);
    unit.runtimeState = {
      ...(unit.runtimeState || {}),
      ...clone(getUnitDefinition(snapshot.abilityCode).runtimeState || {}),
    };
    refreshUnitPresentation(unit);
    return true;
  }

  function destroyUnit(state, unit, reason, payload = {}) {
    if (!unit || !unit.alive) {
      return;
    }

    if (decideEncounterRule(getRuntime(), state, "beforeUnitDestruction", { unit, reason, payload })) {
      refreshUnitPresentation(unit);
      return;
    }

    unit.alive = false;
    unit.destroyedAtTurn = state.battle.turn;
    recordDestroyedUnit(state, unit);
    runEncounterPhase(getRuntime(), state, "unitDestructionRecorded", { unit });

    addLog(state, "destroy", `${unit.name} 被摧毁。`, {
      unitId: unit.id,
      reason,
    });

    runHooks("onDestroyed", state, { ...payload, reason, destroyedUnit: unit }, [unit]);
    runHooks("onUnitDestroyed", state, { ...payload, reason, destroyedUnit: unit });

    if (runUnitDecision("reviveAfterDestruction", state, { destroyedUnit: unit })) return;

    for (const [key, effect] of Object.entries(buffEffects)) {
      if (hasBuff(unit, key)) effect.ownerDestroyed?.(getRuntime(), state, { buff: BUFF_CATALOG[key], unit });
    }

    if (
      unit.runtimeState?.removeOnDestroyed
      && !decideEncounterRule(getRuntime(), state, "keepDestroyedUnit", { unit })
    ) {
      removeUnitFromBattle(state, unit);
    }
  }

  function reviveUnit(state, unit, reason, sourceUnit = null, forcedSide = null) {
    if (!unit || unit.alive) {
      return false;
    }
    const nextSide = forcedSide || getControlSide(unit);
    unit.alive = true;
    unit.destroyedAtTurn = null;
    unit.power = unit.basePower;
    unit.buffs = createBuffState();
    unit.combat.lastBattleUnitId = null;
    unit.runtimeState = clone(getUnitDefinitionForUnit(unit).runtimeState || {});
    moveUnitToSide(state, unit, nextSide);
    refreshUnitPresentation(unit);
    runEncounterPhase(getRuntime(), state, "rosterChanged");

    addLog(state, "hook", `${unit.name} 被重新激活。`, {
      unitId: unit.id,
      reason,
      sourceUnitId: sourceUnit?.id || null,
    });
    return true;
  }

  function enforcePowerBounds(state, unit, detail = {}) {
    if (!unit || !unit.alive) {
      return;
    }

    refreshUnitBuffs(state, unit);

    const maxPower = getUnitDefinitionForUnit(unit).maxPower ?? 9;
    if (unit.power < 0 || unit.power > maxPower) {
      if (decideEncounterRule(getRuntime(), state, "beforeUnitDestruction", {
        unit,
        reason: detail.cause || "power-out-of-range",
        payload: {
          ...detail,
          restorePower: detail.restorePower ?? unit.runtimeState?.lastPowerBeforeDirectChange,
          shadowPowerAtTrigger: unit.power,
        },
      })) {
        refreshUnitPresentation(unit);
        return;
      }
      addLog(state, "rule", `${unit.name} 的 POWER 变为 ${unit.power}，越界摧毁。`, {
        unitId: unit.id,
        value: unit.power,
        ...detail,
      });
      destroyUnit(state, unit, detail.cause || "power-out-of-range", detail);
    }
  }

  function copyAbility(state, recipient, sourceUnit) {
    if (!(recipient && sourceUnit)) {
      return;
    }

    recipient.abilityCode = sourceUnit.abilityCode;
    recipient.runtimeState = clone(
      sourceUnit.runtimeState || getUnitDefinitionForUnit(sourceUnit).runtimeState || {}
    );
    refreshUnitPresentation(recipient);

    addLog(state, "hook", `${recipient.name} 复制了 ${sourceUnit.name} 的能力。`, {
      unitId: recipient.id,
      targetUnitId: sourceUnit.id,
    });
  }

  function clearTurnEndBuffs(state) {
    if (!state.battle) {
      return;
    }

    for (const unit of getAllUnits(state.battle)) {
      if (!unit.alive) {
        continue;
      }
      for (const buff of Object.values(BUFF_CATALOG)) {
        if (buff.timing !== "turn-end" || !hasBuff(unit, buff.key)) {
          continue;
        }
        clearBuff(state, buff.key, unit);
      }
    }
  }

  return {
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
  };
}

module.exports = { createUnitEffects };
