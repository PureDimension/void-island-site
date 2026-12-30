const carterHooks = {
  afterCombatResolved: [
    (runtime, state, { self, attacker }) => {
      if (!attacker || self.alive || attacker.id === self.id ||
          runtime.getControlSide(attacker) !== runtime.getControlSide(self)) return;

      self.basePower = (self.basePower ?? self.power ?? 0) + 1;
      self.power = (self.power ?? 0) + 1;
      runtime.addLog(state, "hook", `${self.name} 触发【升华】，POWER +1。`, {
        unitId: self.id,
        sourceUnitId: attacker.id,
      });
    },
  ],
  reviveAfterDestruction: [
    (runtime, state, { self, destroyedUnit }) => {
      if (!state.battle.stageRuntime?.stage3InstantReviveEnabled ||
          self.id === destroyedUnit.id || runtime.getControlSide(destroyedUnit) !== "enemy") return;

      if (runtime.reviveUnit(state, destroyedUnit, "stage3-carter-turn10", self, "enemy")) {
        runtime.addLog(state, "hook", `【TURN10】${self.name} 立即复活了 ${destroyedUnit.name}。`, {
          unitId: self.id,
          targetUnitId: destroyedUnit.id,
        });
        return true;
      }
    },
  ],
};

module.exports = { carterHooks };
