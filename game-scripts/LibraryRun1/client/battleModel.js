const { hasActiveVirus } = require("../rules/buffEffects");
const {
  BUFF_CATALOG,
  VIRUS_BUFF,
  COGNITIVE_DISSONANCE_BUFF,
} = require("../data/buffs");
const {
  canPlayerCommand,
  canUnitBeTargetedBy,
  findUnit,
  getAllUnits,
  getControlSide,
  getFriendlySupportUnits,
  getUnitDefinitionForUnit: getDefinitionForUnit,
  hasAnyBuff,
  hasBuff,
  pickByPower,
  pickByPriority,
} = require("../engine/units");
const { computeStage3StanceSnapshot: getStage3Polarity } = require("../rules/books");

const VIEW_RUNTIME_HELPERS = {
  findUnit,
};

const TARGET_RULE_RUNTIME = {
  getAllUnits,
  canUnitBeTargetedBy,
  pickByPower,
  pickByPriority,
  getFriendlySupportUnits,
  hasBuff,
  hasAnyBuff,
};

function getDerivedBuffKeys(unit) {
  const derived = [];
  if (unit?.runtimeState?.selfPowerFixed != null) {
    derived.push(COGNITIVE_DISSONANCE_BUFF);
  }
  return derived;
}

function getAllBuffKeys(unit) {
  const actual = Object.values(BUFF_CATALOG)
    .filter((buff) => !buff.derived)
    .filter((buff) => (unit?.buffs?.[buff.key] || 0) > 0)
    .map((buff) => buff.key);
  return [...new Set([...actual, ...getDerivedBuffKeys(unit)])];
}

function getPowerDisplay(unit, gameState) {
  if (!unit) {
    return { value: 0, suffix: "" };
  }

  const bonus = gameState?.battle?.combatPreview?.[unit.id]?.bonus || 0;
  return {
    value: unit.power,
    suffix: bonus > 0 ? `+${bonus}` : "",
  };
}

function summarizeEntry(entry) {
  if (entry.type === "combat") {
    return entry.text.replace(" 攻击 ", " → ");
  }
  if (entry.type === "enemy") {
    return entry.text.replace(" 锁定 ", " → ");
  }
  return entry.text;
}

function buildCenterFeed(logs) {
  const combatKeys = new Set(
    logs
      .filter((entry) => entry.type === "combat" && entry.source === "enemy-open-strike")
      .map((entry) => `${entry.turn}-${entry.attackerId}-${entry.defenderId}`)
  );

  return logs
    .filter((entry) => ["combat", "enemy", "hook", "skill"].includes(entry.type))
    .filter((entry) => {
      if (entry.type !== "enemy" || !entry.attackerId || !entry.targetUnitId) {
        return true;
      }
      return !combatKeys.has(`${entry.turn}-${entry.attackerId}-${entry.targetUnitId}`);
    })
    .slice(-3)
    .map((entry, index) => ({
      key: `${entry.turn}-${entry.type}-${index}-${entry.text}`,
      text: summarizeEntry(entry),
      type: entry.type,
    }));
}

function getAbilityContextEntries(selectedUnit, battle) {
  if (!selectedUnit || !battle) {
    return [];
  }

  const hooks = getDefinitionForUnit(selectedUnit).viewHooks?.inspectorEntries || [];
  return hooks
    .map((hook) => hook(VIEW_RUNTIME_HELPERS, battle, selectedUnit))
    .filter((entry) => entry?.key && entry?.value);
}

function getUnitDisplayMode(unit) {
  return getDefinitionForUnit(unit).display?.mode || "standard";
}

function isManualTargetable(unit) {
  return getDefinitionForUnit(unit).display?.manualTargetable !== false;
}

function getForcedTargetId(battle, attacker) {
  if (!(battle && attacker && attacker.alive)) {
    return null;
  }

  const targetRule = getDefinitionForUnit(attacker).manualTargetRule;
  if (typeof targetRule !== "function") {
    return null;
  }

  const candidates = getAllUnits(battle)
    .filter((unit) => unit.id !== attacker.id)
    .filter((unit) => unit.alive)
    .filter((unit) => getDefinitionForUnit(unit).display?.manualTargetable !== false)
    .filter((unit) => targetRule(TARGET_RULE_RUNTIME, { battle }, {
      self: attacker,
      target: unit,
    }));

  return pickByPriority(candidates, attacker)?.id || null;
}

function canPlayerChooseTarget(battle, attacker, unit) {
  if (!(battle && attacker && attacker.alive && unit && unit.alive) || attacker.id === unit.id) {
    return false;
  }
  const definition = getDefinitionForUnit(unit);
  if (definition.display?.manualTargetable === false) {
    return false;
  }

  const targetRule = getDefinitionForUnit(attacker).manualTargetRule;
  const forcedTargetId = getForcedTargetId(battle, attacker);
  if (typeof targetRule === "function") {
    return !!forcedTargetId && forcedTargetId === unit.id;
  }
  if (forcedTargetId) {
    return forcedTargetId === unit.id;
  }

  if (getDefinitionForUnit(attacker).display?.canTargetFriendly === true) {
    return true;
  }

  return getControlSide(unit) !== getControlSide(attacker)
    || definition.display?.enemyLikeForPlayerTarget === true;
}

function getVirusState(unit) {
  if (!hasBuff(unit, VIRUS_BUFF)) {
    return null;
  }
  return hasActiveVirus(unit) ? "active" : "latent";
}

function hasLockedTarget(unit) {
  return typeof getDefinitionForUnit(unit).manualTargetRule === "function";
}

function getUnitActiveSkills(unit, battle) {
  if (!unit) {
    return [];
  }
  const activeSkills = getDefinitionForUnit(unit).activeSkills || [];
  return activeSkills.map((skill) => ({
    ...skill,
    used: !!battle?.activeSkillUsage?.[skill.key],
  }));
}

function describeBuffs(unit, battle) {
  if (!unit) return [];
  const descriptions = getAllBuffKeys(unit).map(key => {
    const { shortLabel, description } = BUFF_CATALOG[key];
    if (key === COGNITIVE_DISSONANCE_BUFF) {
      const value = unit.runtimeState.selfPowerFixed;
      const label = `【认知失调：${value}】`;
      return { label, description: `${label}：当持有该状态的单位发生战斗时，本场战斗自身 POWER 视为 ${value}；不影响正逆位和时空闭环。` };
    }
    const label = `【${shortLabel}】`;
    return { label, description: `${label}：${description}` };
  });
  if (battle && unit.runtimeState?.stage3NoAttackTurn === battle.turn && unit.abilityCode !== "s3-alchemist-carter") {
    descriptions.push({
      label: "复活回合无法攻击",
      description: "复活回合无法攻击：该单位于本回合开始时被卡特复活，本回合无法攻击或协同攻击。",
    });
  }
  return descriptions;
}

module.exports = {
  getBuffDescriptions: (unit, battle) => describeBuffs(unit, battle).map(item => item.description),
  getBuffShortLabels: (unit, battle) => describeBuffs(unit, battle).map(item => item.label),
  getPowerDisplay,
  buildCenterFeed,
  getAbilityContextEntries,
  getUnitDisplayMode,
  isManualTargetable,
  isPlayerCommandable: canPlayerCommand,
  canPlayerChooseTarget,
  getForcedTargetId,
  getVirusState,
  hasLockedTarget,
  getUnitActiveSkills,
  getStage3Polarity,
};
