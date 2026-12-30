const { EMP_BUFF, MARK_BUFF, VIRUS_BUFF } = require("../data/buffs");

const interferencePowerLoss = 3;

function hasActiveVirus(unit) {
  return !!(unit?.buffs?.[VIRUS_BUFF] > 0 && unit.runtimeState?.virusActivated);
}

function activateVirus(state, unit) {
  if (!unit.alive) return;
  unit.runtimeState = unit.runtimeState || {};
  if (state.battle.turn >= unit.power) unit.runtimeState.virusActivated = true;
}

function oppositeSide(side) {
  return side === "enemy" ? "player" : "enemy";
}

const buffEffects = {
  [EMP_BUFF]: {
    applied(runtime, state, { buff, recipient, sourceUnit }) {
      recipient.power -= interferencePowerLoss;
      runtime.addLog(state, "hook", `${recipient.name} 获得【${buff.shortLabel}】，POWER -${interferencePowerLoss}。`, {
        unitId: recipient.id,
        sourceUnitId: sourceUnit?.id || null,
      });
      runtime.enforcePowerBounds(state, recipient, { cause: buff.key, sourceUnitId: sourceUnit?.id || null });
      return true;
    },
    transferred(runtime, state, { buff, source, target, caster, count }) {
      const restoredPower = interferencePowerLoss * count;
      runtime.clearBuff(state, buff.key, source, { silent: true });
      source.power += restoredPower;
      runtime.addLog(state, "hook", `${source.name} 身上的【${buff.shortLabel}】被重组转移给 ${target.name}，POWER +${restoredPower}。`, {
        unitId: source.id,
        targetUnitId: target.id,
        sourceUnitId: caster?.id || null,
      });
      return true;
    },
    ownerDestroyed(runtime, state, { buff, unit }) {
      if (!unit.combat.lastBattleUnitId) return;
      const opponent = runtime.findUnit(state.battle, unit.combat.lastBattleUnitId);
      if (!opponent?.alive) return;
      runtime.addLog(state, "hook", `${unit.name} 身上的【${buff.shortLabel}】传递给 ${opponent.name}。`, {
        unitId: unit.id,
        targetUnitId: opponent.id,
      });
      runtime.applyBuff(state, buff.key, opponent, unit);
    },
  },
  [MARK_BUFF]: {
    exclusive: true,
  },
  [VIRUS_BUFF]: {
    applied(_runtime, state, { recipient }) {
      recipient.runtimeState = recipient.runtimeState || {};
      recipient.runtimeState.virusActivated = false;
      activateVirus(state, recipient);
    },
    removed(unit) {
      if (unit.runtimeState) delete unit.runtimeState.virusActivated;
    },
    refreshed: activateVirus,
    controlSide: unit => hasActiveVirus(unit) ? oppositeSide(unit.side) : undefined,
    permitsTarget: (target, attackerSide) => !hasActiveVirus(target) || attackerSide !== oppositeSide(target.side),
  },
};

module.exports = { buffEffects, hasActiveVirus };
