const { planGatewayAttack } = require("../../rules/gateway");
const { ANTIBODY_BUFF, MARK_BUFF, BUFF_CATALOG, VIRUS_BUFF } = require("../buffs");
const { defineUnit } = require("./definition");

function buildStage2TargetPool(runtime, state, self) {
  return runtime.getAllUnits(state.battle)
    .filter((unit) => unit.id !== self.id)
    .filter((unit) => unit.alive)
    .filter((unit) => runtime.canUnitBeTargetedBy(self, unit));
}

function macrophageManualTargetRule(runtime, state, { self, target }) {
  const receiver = runtime.pickByPower(
    runtime.getFriendlySupportUnits(state, self).filter((unit) => !runtime.hasAnyBuff(unit)),
    "lowest",
    self
  );
  const expectedTarget = runtime.pickByPower(
    buildStage2TargetPool(runtime, state, self).filter(
      (unit) => unit.id !== receiver?.id
        && !runtime.hasBuff(unit, ANTIBODY_BUFF)
        && !runtime.hasBuff(unit, MARK_BUFF)
    ),
    "lowest",
    self
  );
  return expectedTarget?.id === target?.id;
}

function gatewayManualTargetRule(runtime, state, { self, target }) {
  const receiver = runtime.pickByPower(
    runtime.getFriendlySupportUnits(state, self).filter((unit) => !runtime.hasAnyBuff(unit)),
    "highest",
    self
  );
  const expectedTarget = runtime.pickByPower(
    buildStage2TargetPool(runtime, state, self).filter(
      (unit) => unit.id !== receiver?.id
        && !runtime.hasBuff(unit, ANTIBODY_BUFF)
        && !runtime.hasBuff(unit, MARK_BUFF)
    ),
    "highest",
    self
  );
  return expectedTarget?.id === target?.id;
}

function killerManualTargetRule(runtime, state, { self, target }) {
  const expectedTarget = runtime.pickByPriority(
    buildStage2TargetPool(runtime, state, self).filter((unit) => runtime.hasBuff(unit, MARK_BUFF)),
    self
  );
  return expectedTarget?.id === target?.id;
}

module.exports = {
  "macrophage-command": defineUnit({
    name: "巨噬细胞-指挥",
    power: 4,
    description: `▲：本单位主动攻击之前，令己方中 POWER 最低且没有任何 BUFF 的一个单位获得【${BUFF_CATALOG[ANTIBODY_BUFF].shortLabel}】。`
        + "攻击目标固定为没有【标记】且没有【抗体】、并且 POWER 最低的另一个单位。"
        + "战斗前：目标 POWER 永久 -2，本单位 POWER 永久 +2。",
    tags: ["▲"],
    manualTargetRule: macrophageManualTargetRule,
    hooks: {
        beforeCombat: [
          (runtime, state, { self, attacker, defender, controllerSide }) => {
            if (self.id !== attacker.id) {
              return;
            }

            const receiver = runtime.pickByPower(
              runtime.getFriendlySupportUnits(state, self, controllerSide).filter((unit) => !runtime.hasAnyBuff(unit)),
              "lowest"
            );

            if (receiver) {
              runtime.applyBuff(state, ANTIBODY_BUFF, receiver, self);
            }

            if (!defender?.alive) {
              return;
            }

            defender.power -= 2;
            self.power += 2;
            runtime.addLog(state, "hook", `${self.name} 吸取了 ${defender.name} 的 2 点 POWER。`, {
              unitId: self.id,
              targetUnitId: defender.id,
            });
            runtime.enforcePowerBounds(state, defender, { cause: "macrophage-drain", sourceUnitId: self.id });
            runtime.enforcePowerBounds(state, self, { cause: "macrophage-drain", sourceUnitId: defender.id });
          },
        ],
      },
  }),
  "gateway-b-cell": defineUnit({
    name: "【雪鹿】",
    power: 6,
    description: `▲：本单位主动攻击之前，令己方中 POWER 最高且没有任何 BUFF 的一个单位获得【${BUFF_CATALOG[ANTIBODY_BUFF].shortLabel}】。`
        + "攻击目标固定为没有【标记】且没有【抗体】、并且 POWER 最高的另一个单位。"
        + "本单位不直接战斗，而是令己方所有存活的“巡检单核体”“清理溶酶虫”依次攻击目标。"
        + "▼：行动结束后，复活己方所有已阵亡的“巡检单核体”“清理溶酶虫”“补体屏障”。",
    tags: ["▲", "▼"],
    manualTargetRule: gatewayManualTargetRule,
    planAttack: planGatewayAttack,
    hooks: {
        beforeCombat: [
          (runtime, state, { self, attacker, controllerSide }) => {
            if (self.id !== attacker.id) {
              return;
            }
            const receiver = runtime.pickByPower(
              runtime.getFriendlySupportUnits(state, self, controllerSide).filter((unit) => !runtime.hasAnyBuff(unit)),
              "highest"
            );
            if (receiver) {
              runtime.applyBuff(state, ANTIBODY_BUFF, receiver, self);
            }
          },
        ],
        afterCombat: [
          (runtime, state, { self, attacker, gatewayBurst, controllerSide }) => {
            if (self.id !== attacker?.id && !gatewayBurst) {
              return;
            }
            const candidates = runtime.getAllUnits(state.battle)
              .filter((unit) => !unit.alive && runtime.unitRoles(unit).includes("gateway-revival"));

            for (const unit of candidates) {
              runtime.reviveUnit(state, unit, "gateway-b-cell", self, controllerSide);
            }
          },
        ],
      },
  }),
  "killer-t-protocol": defineUnit({
    name: "杀手T细胞-协议",
    power: 5,
    description: `▲：攻击目标固定为一个持有【${BUFF_CATALOG[MARK_BUFF].shortLabel}】的其他单位。若与持有【${BUFF_CATALOG[MARK_BUFF].shortLabel}】的单位发生战斗，则本次战斗必定胜利。`,
    tags: ["▲"],
    manualTargetRule: killerManualTargetRule,
    hooks: {
        modifyCombatPower: [
          (runtime, state, { self, attacker, defender, currentPower }) => {
            if (self.id !== attacker.id || !runtime.hasBuff(defender, MARK_BUFF)) {
              return currentPower;
            }
            return currentPower + 999;
          },
        ],
        previewCombatBonus: [
          (runtime, state, { self }) => (
            runtime.anyTargetHasBuff(state, self, MARK_BUFF) ? 999 : 0
          ),
        ],
      },
  }),
  "patrol-monocyte": defineUnit({
    roles: ["gateway-support", "gateway-revival"],
    name: "巡检单核体",
    power: 1,
    description: `▼：战斗结束后，使最后一次与本单位战斗且仍存活的单位获得【${BUFF_CATALOG[MARK_BUFF].shortLabel}】。`,
    tags: ["▼"],
    hooks: {
        afterCombat: [
          (runtime, state, { self }) => {
            if (!self.combat.lastBattleUnitId) {
              return;
            }
            const target = runtime.findUnit(state.battle, self.combat.lastBattleUnitId);
            if (!target || !target.alive) {
              return;
            }
            runtime.applyBuff(state, MARK_BUFF, target, self);
          },
        ],
      },
  }),
  "cleaner-lysosome": defineUnit({
    roles: ["gateway-support", "gateway-revival"],
    name: "清理溶酶虫",
    power: 2,
    description: "▲：本单位主动攻击时，若目标 POWER > 5，则目标 POWER -3；否则，直接摧毁目标。",
    tags: ["▲"],
    hooks: {
        beforeCombat: [
          (runtime, state, { self, attacker, defender, combatControl }) => {
            if (self.id !== attacker.id || !defender?.alive) {
              return;
            }

            if (defender.power > 5) {
              defender.power -= 3;
              combatControl.skipResolution = true;
              runtime.addLog(state, "hook", `${self.name} 使 ${defender.name} 的 POWER -3。`, {
                unitId: self.id,
                targetUnitId: defender.id,
              });
              runtime.enforcePowerBounds(state, defender, { cause: "cleaner-weakening", sourceUnitId: self.id });
              return;
            }

            runtime.addLog(state, "hook", `${self.name} 直接清除了 ${defender.name}。`, {
              unitId: self.id,
              targetUnitId: defender.id,
            });
            combatControl.skipResolution = true;
            runtime.destroyUnit(state, defender, "cleaner-execute", {
              sourceUnit: self,
              opponent: self,
            });
          },
        ],
      },
  }),
  "complement-barrier": defineUnit({
    roles: ["gateway-revival"],
    name: "补体屏障",
    power: 3,
    description: "●※：本单位不可主动攻击。若一个己方单位将因战斗被摧毁，且该单位当前 POWER 大于本单位，则改为该单位免于被摧毁，本单位自毁。",
    tags: ["●", "※"],
    display: {
        playerCommandable: false,
        enemyAiCommandable: false,
      },
    hooks: {
        preventCombatDestruction: [
          (runtime, state, { self, threatenedUnit }) => {
            if (!self.alive || self.id === threatenedUnit.id) {
              return false;
            }
            if (!runtime.isSameSupportCamp(self, threatenedUnit)) {
              return false;
            }
            if (threatenedUnit.power <= self.power) {
              return false;
            }

            runtime.addLog(state, "hook", `${self.name} 保护了 ${threatenedUnit.name}，并替其自毁。`, {
              unitId: self.id,
              targetUnitId: threatenedUnit.id,
            });
            runtime.destroyUnit(state, self, "complement-barrier", {
              sourceUnit: threatenedUnit,
            });
            return true;
          },
        ],
      },
  }),
  "lantern": defineUnit({
    name: "灯笼",
    power: 2,
    description: "●：本单位第一次攻击或被攻击进入战斗时，不会因本次战斗被摧毁。▼：该次战斗结束后，本单位永久获得对手当前能力并以新能力取代原能力；不会修改对手能力；该获得不改变目标原本的攻击目标索引逻辑。",
    tags: ["●", "▼"],
    hooks: {
        preventCombatDestruction: [
          (runtime, state, { self, threatenedUnit, attacker, defender }) => {
            if (self.id !== threatenedUnit.id) {
              return false;
            }
            if (self.id !== attacker?.id && self.id !== defender?.id) {
              return false;
            }
            runtime.addLog(state, "hook", `${self.name} 在首次参与战斗时免于被摧毁。`, {
              unitId: self.id,
            });
            return true;
          },
        ],
        afterCombat: [
          (runtime, state, { self, attacker, defender }) => {
            const participated = self.id === attacker?.id || self.id === defender?.id;
            if (!participated) {
              return;
            }
            const opponent = self.id === attacker?.id ? defender : attacker;
            if (!opponent) {
              return;
            }
            runtime.copyAbility(state, self, opponent);
          },
        ],
      },
  }),
  "rattlesnake": defineUnit({
    name: "响尾蛇",
    power: 4,
    description: "●：每当本单位消灭一个敌对单位，自身 POWER 永久 +2。",
    tags: ["●"],
    hooks: {
        afterCombat: [
          (runtime, state, { self, attacker, defender }) => {
            if (!self.alive) {
              return;
            }
            const opponent = self.id === attacker.id ? defender : self.id === defender.id ? attacker : null;
            if (!opponent || opponent.alive) {
              return;
            }
            if (!runtime.areHostile(self, opponent)) {
              return;
            }

            self.power += 2;
            runtime.addLog(state, "hook", `${self.name} 因击毁 ${opponent.name} 而 POWER +2。`, {
              unitId: self.id,
              targetUnitId: opponent.id,
            });
            runtime.enforcePowerBounds(state, self, { cause: "rattlesnake-feed", sourceUnitId: opponent.id });
          },
        ],
      },
  }),
  "phage": defineUnit({
    name: "噬菌体",
    power: 1,
    description: `▲：若本单位攻击或被攻击的对手没有【${BUFF_CATALOG[ANTIBODY_BUFF].shortLabel}】，则使其获得【${BUFF_CATALOG[VIRUS_BUFF].shortLabel}】。`
        + `【${BUFF_CATALOG[VIRUS_BUFF].shortLabel}】：${BUFF_CATALOG[VIRUS_BUFF].description}`,
    tags: ["▲"],
    hooks: {
        beforeCombat: [
          (runtime, state, { self, attacker, defender }) => {
            let target = null;
            if (self.id === attacker.id) {
              target = defender;
            } else if (self.id === defender?.id) {
              target = attacker;
            }
            if (!target?.alive) {
              return;
            }
            if (runtime.hasBuff(target, ANTIBODY_BUFF)) {
              return;
            }
            runtime.applyBuff(state, VIRUS_BUFF, target, self);
          },
        ],
      },
  }),
  "fever-module": defineUnit({
    name: "发热模块",
    power: 3,
    description: "▲：本单位主动攻击时，则除本单位与目标外的所有单位 POWER +1。●：本单位主动攻击时，则不会因本次战斗被摧毁。",
    tags: ["▲", "●"],
    hooks: {
        beforeCombat: [
          (runtime, state, { self, attacker, defender }) => {
            if (self.id !== attacker.id) {
              return;
            }
            for (const unit of runtime.getAllUnits(state.battle)) {
              if (!unit.alive || unit.id === self.id || unit.id === defender.id) {
                continue;
              }
              unit.power += 1;
              runtime.addLog(state, "hook", `${self.name} 使 ${unit.name} 的 POWER +1。`, {
                unitId: self.id,
                targetUnitId: unit.id,
              });
              runtime.enforcePowerBounds(state, unit, { cause: "fever-module", sourceUnitId: self.id });
            }
          },
        ],
        preventCombatDestruction: [
          (runtime, state, { self, threatenedUnit, attacker }) => {
            if (self.id !== threatenedUnit.id || self.id !== attacker.id) {
              return false;
            }
            runtime.addLog(state, "hook", `${self.name} 在主动攻击时免于被摧毁。`, {
              unitId: self.id,
            });
            return true;
          },
        ],
      },
  }),
  "puzzle": defineUnit({
    name: "拼图",
    power: 6,
    description: "▼：若本单位以两块拼图状态完成战斗，则战斗结束后失去一块拼图，并使 POWER -3。若本单位当前只有一块拼图，且本次战斗胜利，则恢复拼图并使 POWER +3。",
    tags: ["▼"],
    runtimeState: {
        pieces: 2,
      },
    hooks: {
        beforeCombat: [
          (runtime, state, { self, attacker, defender }) => {
            if (self.id !== attacker.id && self.id !== defender.id) {
              return;
            }
            if ((self.runtimeState?.pieces ?? 2) !== 2) {
              return;
            }
            self.runtimeState.pendingBreak = true;
          },
        ],
        afterCombat: [
          (runtime, state, { self, attacker, defender }) => {
            const opponent = self.id === attacker.id ? defender : self.id === defender.id ? attacker : null;
            if (!opponent) {
              return;
            }
            if (self.alive && self.runtimeState?.pendingBreak) {
              self.runtimeState.pendingBreak = false;
              self.runtimeState.pieces = 1;
              self.power -= 3;
              runtime.addLog(state, "hook", `${self.name} 在战斗结束后损失了一块拼图，POWER -3。`, {
                unitId: self.id,
              });
              runtime.enforcePowerBounds(state, self, { cause: "puzzle-break" });
              return;
            }
            if (!self.alive) {
              return;
            }
            if ((self.runtimeState?.pieces ?? 2) !== 1) {
              return;
            }
            if (opponent.alive) {
              return;
            }
            self.runtimeState.pieces = 2;
            self.power += 3;
            runtime.addLog(state, "hook", `${self.name} 恢复了完整拼图，POWER +3。`, {
              unitId: self.id,
            });
            runtime.enforcePowerBounds(state, self, { cause: "puzzle-restore" });
          },
        ],
      },
    viewHooks: {
        inspectorEntries: [
          (runtime, battle, self) => ({
            key: "拼图块数",
            value: `${self.runtimeState?.pieces ?? 2}/2`,
          }),
        ],
      },
  }),
};
