const { stage3InvertUnit } = require("../../rules/books");
const { defineUnit, STANDARD_DISPLAY } = require("./definition");
const { isStage3CombatAttacker } = require("./bookRules");

module.exports = {
  "s3-memory-impurity": defineUnit({
    name: "记忆碎片·杂质",
    power: 0,
    description: "●：被战斗摧毁时，使对方【真伪逆转】。",
    tags: ["●"],
    runtimeState: {
        removeOnDestroyed: true,
      },
    hooks: {
        onDestroyed: [
          (runtime, state, { self, reason, opponent }) => {
            if (reason !== "combat" || !opponent?.alive) {
              return;
            }
            stage3InvertUnit(runtime, state, opponent, self);
          },
        ],
      },
  }),
  "s3-memory-matrix": defineUnit({
    name: "记忆碎片·基质",
    power: 1,
    description: "▲：攻击前使影子 POWER +1。●：被战斗摧毁时，使对方【真伪逆转】。",
    tags: ["▲", "●"],
    runtimeState: {
        removeOnDestroyed: true,
      },
    hooks: {
        beforeCombat: [
          (runtime, state, { self, attacker }) => {
            if (!(self.alive && isStage3CombatAttacker(self, attacker))) {
              return;
            }
            const shadow = runtime.findUnit(state.battle, "p-robot");
            if (shadow?.alive) {
              runtime.addDirectPower(state, shadow, 1, {
                sourceUnit: self,
                sourceUnitId: self.id,
              });
              runtime.addLog(state, "hook", `${self.name} 使 ${shadow.name} 的 POWER +1。`, {
                unitId: self.id,
                targetUnitId: shadow.id,
              });
            }
          },
        ],
        onDestroyed: [
          (runtime, state, { self, reason, opponent }) => {
            if (reason !== "combat" || !opponent?.alive) {
              return;
            }
            stage3InvertUnit(runtime, state, opponent, self);
          },
        ],
      },
  }),
  "s3-memory-raw": defineUnit({
    name: "记忆碎片·未整理",
    power: 1,
    description: "▲：攻击前使影子 POWER +2，召唤【记忆碎片•纸鸢】【记忆碎片•水铃儿】【记忆碎片•雪鹿】【记忆碎片•萤草】，并使对方【真伪逆转】。▼：战斗结束后自毁。",
    tags: ["▲"],
    runtimeState: {
      removeOnDestroyed: true,
    },
    hooks: {
      beforeCombat: [
        (runtime, state, { self, attacker, defender }) => {
          if (!(self.alive && isStage3CombatAttacker(self, attacker))) {
            return;
          }
          const shadow = runtime.findUnit(state.battle, "p-robot");
          if (shadow?.alive) {
            runtime.addDirectPower(state, shadow, 2, {
              sourceUnit: self,
              sourceUnitId: self.id,
            });
            runtime.addLog(state, "hook", `${self.name} 使 ${shadow.name} 的 POWER +2。`, {
              unitId: self.id,
              targetUnitId: shadow.id,
            });
          }
          if (!self.runtimeState?.stage3RawSummoned) {
            runtime.summonUnit(state, { template: "s3-memory-kite", id: "s3-memory-kite", slot: 4, side: "player" });
            runtime.summonUnit(state, { template: "s3-memory-waterbell", id: "s3-memory-waterbell", slot: 6, side: "player" });
            runtime.summonUnit(state, { template: "s3-memory-snowdeer", id: "s3-memory-snowdeer", slot: 8, side: "player" });
            runtime.summonUnit(state, { template: "s3-memory-firefly", id: "s3-memory-firefly", slot: 10, side: "player" });
            self.runtimeState = self.runtimeState || {};
            self.runtimeState.stage3RawSummoned = true;
          }
          if (defender?.alive) {
            stage3InvertUnit(runtime, state, defender, self);
          }
        },
      ],
      afterCombat: [
        (runtime, state, { self, attacker, defender }) => {
          if (!isStage3CombatAttacker(self, attacker)) {
            return;
          }
          runtime.destroyUnit(state, self, "stage3-raw-self-destroy", { attacker, defender });
        },
      ],
    },
  }),
  "s3-memory-signal": defineUnit({
    name: "记忆碎片·信号工蜂",
    power: 3,
    description: "▲：攻击后使对方【真伪逆转】。本回合之后每个攻击的单位，在攻击时获得上一个攻击者的 POWER。",
    tags: ["▲"],
    hooks: {
        modifyCombatPower: [
          (runtime, state, { self, attacker, currentPower }) => {
            if (self.id !== attacker?.id || state.battle.stageRuntime.stage3SignalBoostTurn !== state.battle.turn) {
              return currentPower;
            }
            const previousAttacker = runtime.getPreviousCombatAttacker(state);
            return previousAttacker ? currentPower + previousAttacker.power : currentPower;
          },
        ],
        previewCombatBonus: [
          (runtime, state, { self }) => {
            if (state.battle.stageRuntime.stage3SignalBoostTurn !== state.battle.turn) {
              return 0;
            }
            const previousAttacker = runtime.getPreviousCombatAttacker(state);
            return previousAttacker && previousAttacker.id !== self.id ? previousAttacker.power : 0;
          },
        ],
        afterCombat: [
          (runtime, state, { self, attacker, defender }) => {
            if (!(self.alive && isStage3CombatAttacker(self, attacker))) {
              return;
            }
            state.battle.stageRuntime.stage3SignalBoostTurn = state.battle.turn;
            if (defender?.alive) {
              stage3InvertUnit(runtime, state, defender, self);
            }
          },
        ],
      },
  }),
  "s3-memory-kite": defineUnit({
    name: "记忆碎片•纸鸢",
    power: 3,
    description: "▲：攻击时使对方【真伪逆转】并减少 X POWER，X 为本单位已发动攻击的次数。●：本单位免疫 POWER 为 X 以上单位的战斗伤害。",
    tags: ["▲", "●"],
    runtimeState: {
      stage3AttackCount: 0,
      removeOnDestroyed: true,
    },
    viewHooks: {
      inspectorEntries: [
        (runtime, battle, self) => ({
          key: "已发动次数",
          value: `${self.runtimeState?.stage3AttackCount ?? 0}`,
        }),
      ],
    },
    hooks: {
      beforeCombat: [
        (runtime, state, { self, attacker, defender }) => {
          if (!(self.alive && isStage3CombatAttacker(self, attacker) && defender?.alive)) {
            return;
          }
          const nextCount = (self.runtimeState?.stage3AttackCount || 0) + 1;
          self.runtimeState.stage3AttackCount = nextCount;
          self.runtimeState.stage3CurrentAttackCount = nextCount;
          stage3InvertUnit(runtime, state, defender, self);
          runtime.addDirectPower(state, defender, -nextCount, {
            sourceUnit: self,
            sourceUnitId: self.id,
          });
          runtime.addLog(state, "hook", `${self.name} 使 ${defender.name} 的 POWER -${nextCount}。`, {
            unitId: self.id,
            targetUnitId: defender.id,
          });
          runtime.enforcePowerBounds(state, defender, {
            cause: "stage3-kite-cut",
            sourceUnitId: self.id,
          });
        },
      ],
      preventCombatDestruction: [
        (runtime, state, { self, threatenedUnit, attacker, defender }) => {
          if (self.id !== threatenedUnit.id) {
            return false;
          }
          const opponent = self.id === attacker?.id ? defender : attacker;
          if (!opponent?.alive) {
            return false;
          }
          const threshold = self.runtimeState?.stage3CurrentAttackCount ?? self.runtimeState?.stage3AttackCount ?? 0;
          const opponentPower = runtime.getCombatSeenPower(opponent, { attacker, defender });
          return opponentPower >= threshold;
        },
      ],
      afterCombat: [
        (runtime, state, { self, attacker }) => {
          if (self.id === attacker?.id) {
            delete self.runtimeState.stage3CurrentAttackCount;
          }
        },
      ],
    },
  }),
  "s3-memory-waterbell": defineUnit({
    name: "记忆碎片•水铃儿",
    power: 4,
    description: "▲：如果目标持有【认知失调】，反转本场战斗结果并清除认知失调。●：本单位可以对友方单位发动攻击。",
    tags: ["▲", "●"],
    display: {
      ...STANDARD_DISPLAY,
      canTargetFriendly: true,
    },
    runtimeState: {
      removeOnDestroyed: true,
    },
    hooks: {
      beforeCombat: [
        (runtime, state, { self, attacker, defender, combatControl }) => {
          if (!(self.alive && isStage3CombatAttacker(self, attacker) && defender?.alive)) {
            return;
          }
          if (defender.runtimeState?.selfPowerFixed == null) {
            return;
          }
          combatControl.reverseOutcome = true;
          delete defender.runtimeState.selfPowerFixed;
          runtime.addLog(state, "hook", `${self.name} 反转了本场战斗结果，并清除了 ${defender.name} 身上的【认知失调】。`, {
            unitId: self.id,
            targetUnitId: defender.id,
          });
        },
      ],
    },
  }),
  "s3-memory-mission": defineUnit({
    name: "记忆碎片·使命",
    power: 1,
    description: "◆：使场上任意单位 POWER 增加或减少【已生效的时空闭环 POWER 数量】。▼：攻击时，使对方 POWER 变更为 5。",
    tags: ["◆", "▲"],
    viewHooks: {
    inspectorEntries: [
      (runtime, battle) => {
        const protect = battle?.stageRuntime?.stage3TimeLoopProtect || [];
        const destroy = battle?.stageRuntime?.stage3TimeLoopDestroy || [];
        const loopCount = new Set([...protect, ...destroy]).size;
        return {
          key: "当前修正值",
          value: `±${loopCount}`,
        };
      },
    ],
  },
    hooks: {
        beforeCombat: [
          (runtime, state, { self, attacker, defender }) => {
            if (!(self.alive && isStage3CombatAttacker(self, attacker) && defender?.alive)) {
              return;
            }
            runtime.applyDirectPowerChange(state, defender, 5, {
              sourceUnit: self,
              sourceUnitId: self.id,
            });
            runtime.addLog(state, "hook", `${self.name} 将 ${defender.name} 的 POWER 变更为 5。`, {
              unitId: self.id,
              targetUnitId: defender.id,
            });
          },
        ],
      },
  }),
  "s3-memory-gateway": defineUnit({
    name: "记忆碎片·调度B细胞-网关",
    power: 7,
    description: "▲：攻击时，使【记忆碎片·信号工蜂】【记忆碎片·纸鸢】【记忆碎片·水铃儿】依次对目标发起攻击；之后复活所有已被摧毁的【记忆碎片·信号工蜂】【记忆碎片·纸鸢】【记忆碎片·水铃儿】。",
    tags: ["▲"],
    hooks: {
        afterCombat: [
          (runtime, state, { self, attacker }) => {
            if (!(self.alive && isStage3CombatAttacker(self, attacker))) {
              return;
            }
            ["s3-memory-signal", "s3-memory-kite", "s3-memory-waterbell"].forEach((id) => {
              const unit = runtime.findUnit(state.battle, id);
              if (unit && !unit.alive) {
                runtime.reviveUnit(state, unit, "stage3-memory-gateway", self, "player");
              }
            });
          },
        ],
      },
  }),
  "s3-memory-snowdeer": defineUnit({
    name: "记忆碎片•雪鹿",
    power: 5,
    description: "▼：攻击后，使己方所有单位的 POWER 增加当前时刻场上已被摧毁的敌方单位数量。",
    tags: ["▼"],
    runtimeState: {
      removeOnDestroyed: true,
    },
    hooks: {
      afterCombat: [
        (runtime, state, { self, attacker }) => {
          if (!(self.alive && isStage3CombatAttacker(self, attacker))) {
            return;
          }
          const destroyedEnemyCount = runtime.getAllUnits(state.battle)
            .filter((unit) => !unit.alive)
            .filter((unit) => runtime.getControlSide(unit) === "enemy")
            .length;
          if (!destroyedEnemyCount) {
            return;
          }
          runtime.getAllUnits(state.battle)
            .filter((unit) => unit.alive)
            .filter((unit) => runtime.getControlSide(unit) === "player")
            .forEach((unit) => {
              runtime.addDirectPower(state, unit, destroyedEnemyCount, {
                sourceUnit: self,
                sourceUnitId: self.id,
              });
              runtime.addLog(state, "hook", `${self.name} 使 ${unit.name} 的 POWER +${destroyedEnemyCount}。`, {
                unitId: self.id,
                targetUnitId: unit.id,
              });
            });
          runtime.getAllUnits(state.battle)
            .filter((unit) => unit.alive)
            .forEach((unit) => runtime.enforcePowerBounds(state, unit, {
              cause: "stage3-snowdeer-boost",
              sourceUnitId: self.id,
            }));
        },
      ],
    },
  }),
  "s3-memory-firefly": defineUnit({
    name: "记忆碎片•萤草",
    power: 4,
    description: "▲：攻击前使目标及其左右两个单位【真伪逆转】。▼：攻击后使自身能力变为上一个被摧毁的己方单位的能力。",
    tags: ["▲", "▼"],
    runtimeState: {
      removeOnDestroyed: true,
    },
    hooks: {
      beforeCombat: [
        (runtime, state, { self, attacker, defender }) => {
          if (!(self.alive && isStage3CombatAttacker(self, attacker) && defender?.alive)) {
            return;
          }
          const sameSideUnits = runtime.getAllUnits(state.battle)
            .filter((unit) => unit.alive)
            .filter((unit) => runtime.getControlSide(unit) === runtime.getControlSide(defender))
            .sort((a, b) => a.slot - b.slot);
          const centerIndex = sameSideUnits.findIndex((unit) => unit.id === defender.id);
          [centerIndex - 1, centerIndex, centerIndex + 1]
            .map((index) => sameSideUnits[index])
            .filter(Boolean)
            .forEach((unit) => stage3InvertUnit(runtime, state, unit, self));
        },
      ],
      afterCombat: [
        (runtime, state, { self, attacker }) => {
          if (!(self.alive && self.id === attacker?.id)) {
            return;
          }
          const snapshot = state?.battle?.stageRuntime?.stage3LastDestroyedFriendlyAbility;
          if (!snapshot || snapshot.abilityCode === self.abilityCode) {
            return;
          }
          runtime.applyAbilitySnapshotToUnit(self, snapshot);
          runtime.addLog(state, "hook", `${self.name} 继承了上一个被摧毁己方单位的能力。`, {
            unitId: self.id,
          });
        },
      ],
    },
  }),
};
