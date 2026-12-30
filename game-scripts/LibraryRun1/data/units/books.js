const { carterHooks } = require("../../rules/carter");
const { addStage3GlobalLoop, getStage3Stance, stage3InvertUnit } = require("../../rules/books");
const { mergeHooks, defineUnit } = require("./definition");
const { isStage3CombatAttacker } = require("./bookRules");

function buildStage3AttackBookHooks(handlers = {}) {
  return mergeHooks({
    beforeCombat: [
      (runtime, state, { self, attacker, defender, combatControl }) => {
        if (!isStage3CombatAttacker(self, attacker) || !self.runtimeState?.stage3Seal) {
          return;
        }

        const target = defender;
        const stance = getStage3Stance(self);
        self.runtimeState.stage3LastStance = stance;

        if (stance === "upright") {
          handlers.onUprightBefore?.(runtime, state, { self, target, attacker, defender, combatControl });
        } else if (stance === "reversed") {
          handlers.onReversedBefore?.(runtime, state, { self, target, attacker, defender, combatControl });
        }
      },
    ],
    afterCombat: [
      (runtime, state, { self, attacker, defender, combatControl, ...rest }) => {
        if (!isStage3CombatAttacker(self, attacker) || !self.runtimeState?.stage3Seal) {
          return;
        }

        const target = defender;
        const stance = self.runtimeState?.stage3LastStance || getStage3Stance(self);

        if (self.alive && stance === "upright") {
          handlers.onUprightAfter?.(runtime, state, {
            self,
            target,
            attacker,
            defender,
            combatControl,
            ...rest,
          });
        } else if (self.alive && stance === "reversed") {
          handlers.onReversedAfter?.(runtime, state, {
            self,
            target,
            attacker,
            defender,
            combatControl,
            ...rest,
          });
        }

        if (self.alive && (stance === "upright" || stance === "reversed")) {
          stage3InvertUnit(runtime, state, self, self);
        }
      },
    ],
  });
}

function stage3EnemyUnitsByControl(runtime, state, side) {
  return runtime.getAllUnits(state.battle)
    .filter((unit) => unit.alive)
    .filter((unit) => runtime.getControlSide(unit) === side);
}

function stage3PickLeftmostByPower(runtime, units, mode, reference) {
  return runtime.pickByPower(units, mode, reference);
}

function stage3PickLowestUnprotectedLoopPower(state) {
  const protect = state?.battle?.stageRuntime?.stage3TimeLoopProtect || [];
  for (let value = 0; value <= 9; value += 1) {
    if (!protect.includes(value)) {
      return value;
    }
  }
  return null;
}

function stage3PickHighestUndestroyedLoopPower(state) {
  const destroy = state?.battle?.stageRuntime?.stage3TimeLoopDestroy || [];
  for (let value = 9; value >= 0; value -= 1) {
    if (!destroy.includes(value)) {
      return value;
    }
  }
  return null;
}

module.exports = {
  "s3-alchemist-carter": defineUnit({
    hooks: carterHooks,
    name: "炼金术士卡特",
    power: 0,
    description: "●【永恒】：每个敌方回合开始时，复活全部已被摧毁的友方单位；本单位本轮不可攻击或协同攻击。●【终局】：本关 NE 的阶段要求依次为 2 / 3 / 4 / 5 / 6；若回合结束时本单位已死亡，且本回合敌方连续攻击次数达到当前要求，则击破一个阶段并进入下一阶段。●【TURN5】：立刻复活全部电脑方单位，将元素之书和灵魂之书【真伪逆转】；所有敌方主单位获得“协同攻击-<上一个单位>”。",
    tags: ["●"],
    runtimeState: {
      stage3Book: true,
    },
    viewHooks: {
      inspectorEntries: [
        (runtime, battle) => {
          const thresholds = battle?.stageRuntime?.stage3EndgameThresholds || [];
          const index = battle?.stageRuntime?.stage3EndgameIndex || 0;
          const value = thresholds[index];
          return Number.isFinite(value)
            ? { key: "当前终局要求", value: `连续攻击 ≥ ${value}` }
            : null;
        },
      ],
    },
  }),
  "s3-book-element": defineUnit({
    name: "元素之书",
    power: 9,
    description: "【正位】攻击后，使对方 POWER -X，X = 自身 POWER。 【逆位】攻击前，使全体玩家方单位 POWER -1。攻击后【真伪逆转】。",
    runtimeState: {
        stage3Book: true,
        stage3Seal: true,
      },
    hooks: buildStage3AttackBookHooks({
      onUprightAfter: (runtime, state, { self, target, attacker, defender }) => {
        if (!target?.alive) {
          return;
        }
        const amount = runtime.getCombatSeenPower(self, { attacker, defender });
        runtime.addDirectPower(state, target, -amount, {
          sourceUnit: self,
          sourceUnitId: self.id,
        });
        runtime.addLog(state, "hook", `${self.name} 以【正位】使 ${target.name} 的 POWER -${amount}。`, {
          unitId: self.id,
          targetUnitId: target.id,
        });
        runtime.enforcePowerBounds(state, target, { cause: "stage3-element-upright", sourceUnitId: self.id });
      },
      onReversedBefore: (runtime, state, { self }) => {
        stage3EnemyUnitsByControl(runtime, state, "player").forEach((unit) => {
          runtime.addDirectPower(state, unit, -1, {
            sourceUnit: self,
            sourceUnitId: self.id,
          });
          runtime.addLog(state, "hook", `${self.name} 以【逆位】使 ${unit.name} 的 POWER -1。`, {
            unitId: self.id,
            targetUnitId: unit.id,
          });
          runtime.enforcePowerBounds(state, unit, { cause: "stage3-element-reversed", sourceUnitId: self.id });
        });
      },
    }),
  }),
  "s3-book-strength": defineUnit({
    name: "力量之书",
    power: 8,
    description: "【正位】攻击后，使己方 POWER 最低的单位 POWER +X，X = 自身 POWER。若并列，按从左到右。 【逆位】攻击前，使己方 POWER 最低的两个单位 POWER +3。若并列，按从左到右。攻击后【真伪逆转】。",
    runtimeState: {
        stage3Book: true,
        stage3Seal: true,
      },
    hooks: buildStage3AttackBookHooks({
      onUprightAfter: (runtime, state, { self }) => {
        const allies = stage3EnemyUnitsByControl(runtime, state, runtime.getControlSide(self));
        const recipient = stage3PickLeftmostByPower(runtime, allies, "lowest", self);
        if (!recipient) {
          return;
        }
        runtime.addDirectPower(state, recipient, self.power, {
          sourceUnit: self,
          sourceUnitId: self.id,
        });
        runtime.addLog(state, "hook", `${self.name} 以【正位】使 ${recipient.name} 的 POWER +${self.power}。`, {
          unitId: self.id,
          targetUnitId: recipient.id,
        });
        runtime.enforcePowerBounds(state, recipient, { cause: "stage3-strength-upright", sourceUnitId: self.id });
      },
      onReversedBefore: (runtime, state, { self }) => {
        const allies = stage3EnemyUnitsByControl(runtime, state, runtime.getControlSide(self))
          .sort((a, b) => a.power - b.power || a.slot - b.slot)
          .slice(0, 2);
        allies.forEach((recipient) => {
          runtime.addDirectPower(state, recipient, 3, {
            sourceUnit: self,
            sourceUnitId: self.id,
          });
          runtime.addLog(state, "hook", `${self.name} 以【逆位】使 ${recipient.name} 的 POWER +3。`, {
            unitId: self.id,
            targetUnitId: recipient.id,
          });
          runtime.enforcePowerBounds(state, recipient, { cause: "stage3-strength-reversed", sourceUnitId: self.id });
        });
      },
    }),
  }),
  "s3-book-soul": defineUnit({
    name: "灵魂之书",
    power: 7,
    description: "【正位】攻击前，使玩家方 POWER 最高的单位获得【认知失调 X】，X = 自身 POWER。若并列，按从左到右。 【逆位】攻击后，使所有 POWER 高于 X 的玩家方单位获得【认知失调 X】，X = 自身 POWER。 【认知失调 X】：当持有该状态的单位发生战斗时，本场战斗自身 POWER 视为 X；不影响正逆位和时空闭环。攻击后【真伪逆转】。",
    runtimeState: {
        stage3Book: true,
        stage3Seal: true,
      },
    hooks: buildStage3AttackBookHooks({
      onUprightBefore: (runtime, state, { self }) => {
        const targets = stage3EnemyUnitsByControl(runtime, state, "player");
        const recipient = stage3PickLeftmostByPower(runtime, targets, "highest", self);
        if (!recipient) {
          return;
        }
        recipient.runtimeState = recipient.runtimeState || {};
        recipient.runtimeState.selfPowerFixed = self.power;
        runtime.addLog(state, "hook", `${self.name} 以【正位】使 ${recipient.name} 获得【认知失调 ${self.power}】。`, {
          unitId: self.id,
          targetUnitId: recipient.id,
        });
      },
      onReversedAfter: (runtime, state, { self }) => {
        stage3EnemyUnitsByControl(runtime, state, "player")
          .filter((unit) => unit.power > self.power)
          .forEach((unit) => {
            unit.runtimeState = unit.runtimeState || {};
            unit.runtimeState.selfPowerFixed = self.power;
            runtime.addLog(state, "hook", `${self.name} 以【逆位】使 ${unit.name} 获得【认知失调 ${self.power}】。`, {
              unitId: self.id,
              targetUnitId: unit.id,
            });
          });
      },
    }),
  }),
  "s3-book-space": defineUnit({
    name: "时空之书",
    power: 6,
    description: "【正位】攻击前，使一个最低的、未被【保护】的 POWER 值获得【时空闭环-保护】。 【逆位】攻击前，使一个最高的、未被【摧毁】的 POWER 值获得【时空闭环-摧毁】。 【时空闭环-保护 X】：仅作用于敌方单位。敌方单位以 POWER X 进入战斗时，直到攻击与攻击后效果全部结算完毕后才会被摧毁。 【时空闭环-摧毁 X】：仅作用于敌方单位。敌方单位以 POWER X 进入战斗时，本场战斗电脑方必定胜利。 【保护】与【摧毁】可以重叠在同一个 POWER 值上。攻击后【真伪逆转】。",
    runtimeState: {
        stage3Book: true,
        stage3Seal: true,
      },
    hooks: buildStage3AttackBookHooks({
      onUprightBefore: (runtime, state, { self }) => {
        const value = stage3PickLowestUnprotectedLoopPower(state);
        if (!Number.isFinite(value)) {
          return;
        }
        addStage3GlobalLoop(state, "protect", value);
        runtime.addLog(state, "hook", `${self.name} 以【正位】使 POWER ${value} 获得【时空闭环-保护】。`, {
          unitId: self.id,
        });
      },
      onReversedBefore: (runtime, state, { self }) => {
        const value = stage3PickHighestUndestroyedLoopPower(state);
        if (!Number.isFinite(value)) {
          return;
        }
        addStage3GlobalLoop(state, "destroy", value);
        runtime.addLog(state, "hook", `${self.name} 以【逆位】使 POWER ${value} 获得【时空闭环-摧毁】。`, {
          unitId: self.id,
        });
      },
    }),
  }),
};
