const { BUFF_CATALOG, EMP_BUFF } = require("../buffs");
const { defineUnit } = require("./definition");

module.exports = {
  "waterbell": defineUnit({
    name: "【水铃儿】",
    power: 3,
    description: "无能力。",
  }),
  "signal-bee": defineUnit({
    name: "信号工蜂",
    power: 1,
    description: "▲：若上一个主动攻击者存活，则本次战斗 POWER + 该单位当前 POWER。",
    tags: ["▲"],
    hooks: {
        modifyCombatPower: [
          (runtime, state, { currentPower }) => {
            const previousAttacker = runtime.getPreviousCombatAttacker(state);
            return previousAttacker ? currentPower + previousAttacker.power : currentPower;
          },
        ],
        previewCombatBonus: [
          (runtime, state) => {
            const previousAttacker = runtime.getPreviousCombatAttacker(state);
            return previousAttacker ? previousAttacker.power : 0;
          },
        ],
      },
    viewHooks: {
        inspectorEntries: [
          (runtime, battle) => {
            const previousAttacker = runtime.findUnit(battle, battle.lastCombatAttackerId);
            return {
              key: "上一个主动攻击者",
              value: previousAttacker?.alive ? previousAttacker.name : "当前没有存活的对象",
            };
          },
        ],
      },
  }),
  "monitor-bee": defineUnit({
    name: "监视工蜂",
    power: 2,
    description: "▲：若上一个被攻击者存活，则本次战斗 POWER + 该单位当前 POWER。",
    tags: ["▲"],
    hooks: {
        modifyCombatPower: [
          (runtime, state, { currentPower }) => {
            const previousDefender = runtime.getPreviousCombatDefender(state);
            return previousDefender ? currentPower + previousDefender.power : currentPower;
          },
        ],
        previewCombatBonus: [
          (runtime, state) => {
            const previousDefender = runtime.getPreviousCombatDefender(state);
            return previousDefender ? previousDefender.power : 0;
          },
        ],
      },
    viewHooks: {
        inspectorEntries: [
          (runtime, battle) => {
            const previousDefender = runtime.findUnit(battle, battle.lastCombatDefenderId);
            return {
              key: "上一个被攻击者",
              value: previousDefender?.alive ? previousDefender.name : "当前没有存活的对象",
            };
          },
        ],
      },
  }),
  "battle-module": defineUnit({
    name: "战斗模块",
    power: 5,
    description: "●：不会因战斗失败被摧毁。每次参与战斗后，若仍存活，则 POWER 永久 -1。",
    tags: ["●"],
    hooks: {
        preventCombatDestruction: [
          (runtime, state, { self, threatenedUnit }) => {
            if (self.id !== threatenedUnit.id) {
              return false;
            }
            runtime.addLog(state, "hook", `${self.name} 免于因战斗被摧毁。`, {
              unitId: self.id,
            });
            return true;
          },
        ],
        afterCombat: [
          (runtime, state, { self, attacker, defender, combatControl }) => {
            if (self.id !== attacker.id && self.id !== defender.id) {
              return;
            }
            if (!self.alive) {
              return;
            }
            self.power -= 1;
            runtime.addLog(state, "hook", `${self.name} 战后 POWER -1。`, {
              unitId: self.id,
            });
            runtime.enforcePowerBounds(state, self, { cause: "battle-module-wear" });
          },
        ],
      },
  }),
  "emp-module": defineUnit({
    name: "电磁干扰模块",
    power: 1,
    description: `▼：若本单位因战斗被摧毁，则与之战斗的单位获得【${BUFF_CATALOG[EMP_BUFF].shortLabel}】。`
        + `【${BUFF_CATALOG[EMP_BUFF].shortLabel}】：${BUFF_CATALOG[EMP_BUFF].description}`,
    tags: ["▼"],
    hooks: {
        onDestroyed: [
          (runtime, state, { self, reason, opponent }) => {
            if (reason !== "combat" || !opponent || !opponent.alive) {
              return;
            }
            runtime.applyBuff(state, EMP_BUFF, opponent, self);
          },
        ],
      },
  }),
  "growth-module": defineUnit({
    name: "成长模块",
    power: 0,
    description: "▲：本次战斗 POWER +X。X = 本关内已被摧毁的单位数量。",
    tags: ["▲"],
    hooks: {
        modifyCombatPower: [
          (runtime, state, { currentPower }) => currentPower + runtime.destroyedCount(state),
        ],
        previewCombatBonus: [
          (runtime, state) => runtime.destroyedCount(state),
        ],
      },
  }),
  "disguise-module": defineUnit({
    recordsPlayerAttack: false,
    name: "伪装模块",
    power: 3,
    description: "●：除己方回合中可主动攻击外，其余情况下，本单位被视为敌方单位。",
    tags: ["●"],
    display: {
        mode: "split",
        enemyLikeForPlayerTarget: true,
        enemyLikeForEnemyActor: true,
        excludedFromEnemyAutoTarget: true,
      },
  }),
  "alpha": defineUnit({
    name: "安全护卫α",
    power: 5,
    description: "▲：本单位主动发起攻击时，则本次战斗 POWER +3。",
    tags: ["▲"],
    hooks: {
        modifyCombatPower: [
          (runtime, state, { self, attacker, currentPower }) => (
            self.id === attacker.id ? currentPower + 3 : currentPower
          ),
        ],
        previewCombatBonus: [() => 3],
      },
  }),
  "beta": defineUnit({
    name: "安全护卫β",
    power: 3,
    description: "▲：若本单位作为被攻击者进入战斗，则本次战斗 POWER +3。",
    tags: ["▲"],
    hooks: {
        modifyCombatPower: [
          (runtime, state, { self, defender, currentPower }) => (
            self.id === defender.id ? currentPower + 3 : currentPower
          ),
        ],
        previewCombatBonus: [() => 3],
      },
  }),
  "gamma": defineUnit({
    name: "【纸鸢】",
    power: 9,
    description: "●※：每当 α 或 β 发生战斗，本单位 POWER 永久 -1；若该次战斗中 α 或 β 被摧毁，则再额外 POWER 永久 -1。",
    tags: ["●", "※"],
    hooks: {
        afterCombat: [
          (runtime, state, { self, attacker, defender, combatControl }) => {
            if (!self.alive) {
              return;
            }

            const watchedCodes = new Set(["alpha", "beta"]);
            const watchedInBattle = watchedCodes.has(attacker.code) || watchedCodes.has(defender.code);
            if (!watchedInBattle) {
              return;
            }

            self.power -= 1;
            runtime.addLog(state, "hook", `${self.name} 因 α/β 参战而 POWER -1。`, {
              unitId: self.id,
            });
            runtime.enforcePowerBounds(state, self, { cause: "gamma-passive" });

            const watchedDestroyed =
              (!attacker.alive && watchedCodes.has(attacker.code))
              || (!defender.alive && watchedCodes.has(defender.code));

            if (!self.alive || !watchedDestroyed) {
              return;
            }

            self.power -= 1;
            runtime.addLog(state, "hook", `${self.name} 因 α/β 被摧毁而额外 POWER -1。`, {
              unitId: self.id,
            });
            runtime.enforcePowerBounds(state, self, { cause: "gamma-extra" });
          },
        ],
      },
  }),
  "cipher": defineUnit({
    name: "密文",
    power: 1,
    description: "●：不会被选为攻击目标。",
    tags: ["●"],
    display: {
        manualTargetable: false,
        combatTargetable: false,
      },
  }),
};
