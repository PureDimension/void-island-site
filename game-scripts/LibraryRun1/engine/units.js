const { buffEffects } = require("../rules/buffEffects");
const { BUFF_CATALOG } = require("../data/buffs");
const { getUnitDefinition } = require("../data/units/catalog");
const { clone } = require("./common");

function createBuffState() {
  return Object.values(BUFF_CATALOG).reduce((result, buff) => {
    result[buff.key] = 0;
    return result;
  }, {});
}

function getUnitDefinitionForUnit(unit) {
  return getUnitDefinition(unit?.abilityCode || unit?.code);
}

function recordsPlayerAttack(unit) {
  return getUnitDefinition(unit.code).recordsPlayerAttack !== false;
}

function abilityRoles(unit) {
  return getUnitDefinitionForUnit(unit).roles || [];
}

function unitRoles(unit) {
  return getUnitDefinition(unit.code).roles || [];
}

function getDisplayConfig(unit) {
  return getUnitDefinitionForUnit(unit).display || {};
}

function refreshUnitPresentation(unit) {
  const definition = getUnitDefinitionForUnit(unit);
  unit.description = unit.descriptionOverride || definition.description;
  unit.tags = clone(unit.tagsOverride || definition.tags || []);
  unit.display = { ...definition.display };
  unit.combatTargetable = unit.display.combatTargetable !== false;
  return unit;
}

function createUnit({ id, slot, side, code, name, power, description, tags, buffs = null }) {
  const unit = {
    id,
    slot,
    side,
    baseSide: side,
    code,
    abilityCode: code,
    name,
    power,
    basePower: power,
    descriptionOverride: description || null,
    tagsOverride: tags || null,
    description: "",
    tags: [],
    display: {},
    combatTargetable: true,
    alive: true,
    destroyedAtTurn: null,
    buffs: {
      ...createBuffState(),
      ...(buffs || {}),
    },
    combat: {
      battlesFought: 0,
      kills: 0,
      lastBattleUnitId: null,
    },
    runtimeState: clone(getUnitDefinition(code).runtimeState || {}),
  };
  return refreshUnitPresentation(unit);
}

function instantiateLineup(state, stageId, lineup) {
  return lineup.map((entry) => {
    const template = entry.templateByMode?.[state?.campaign?.mode] || entry.template;
    const definition = getUnitDefinition(template);
    return createUnit({
      id: entry.id,
      slot: entry.slot,
      side: entry.side,
      code: template,
      name: entry.name || definition.name,
      power: entry.power ?? definition.power,
      description: entry.description,
      tags: entry.tags,
      buffs: entry.buffs,
    });
  });
}

function updateUnitPresentation(unit, options = {}) {
  if (!unit) {
    return unit;
  }
  if (Object.prototype.hasOwnProperty.call(options, "description")) {
    unit.descriptionOverride = options.description;
  }
  if (Object.prototype.hasOwnProperty.call(options, "tags")) {
    unit.tagsOverride = options.tags;
  }
  if (Object.prototype.hasOwnProperty.call(options, "name")) {
    unit.name = options.name;
  }
  return refreshUnitPresentation(unit);
}

function getAllUnits(battle) {
  return [...battle.playerUnits, ...battle.enemyUnits];
}

function findUnit(battle, unitId) {
  return getAllUnits(battle).find((unit) => unit.id === unitId) || null;
}

function resolvePriorityReferenceSide(reference) {
  if (!reference) {
    return null;
  }
  if (typeof reference === "string") {
    return reference;
  }
  return getControlSide(reference);
}

function priorityCompare(a, b, reference = null) {
  const referenceSide = resolvePriorityReferenceSide(reference);
  if (referenceSide) {
    const aIsEnemy = getControlSide(a) !== referenceSide;
    const bIsEnemy = getControlSide(b) !== referenceSide;
    if (aIsEnemy !== bIsEnemy) {
      return aIsEnemy ? -1 : 1;
    }
  }
  if (a.side !== b.side) {
    return a.side === "enemy" ? -1 : 1;
  }
  return a.slot - b.slot;
}

function sortBySlot(units) {
  return [...units].sort((a, b) => a.slot - b.slot);
}

function sortByPriority(units, reference = null) {
  return [...units].sort((a, b) => priorityCompare(a, b, reference));
}

function pickByPriority(units, reference = null) {
  return sortByPriority(units, reference)[0] || null;
}

function pickByPower(units, mode, reference = null) {
  if (!units.length) {
    return null;
  }
  const values = units.map((unit) => unit.power);
  const targetPower = mode === "highest" ? Math.max(...values) : Math.min(...values);
  return pickByPriority(units.filter((unit) => unit.power === targetPower), reference);
}

function alivePlayerUnits(state) {
  return getAllUnits(state.battle)
    .filter((unit) => unit.alive)
    .filter((unit) => getControlSide(unit) === "player");
}

function aliveEnemyUnits(state) {
  return getAllUnits(state.battle)
    .filter((unit) => unit.alive)
    .filter((unit) => getControlSide(unit) === "enemy");
}

function hasBuff(unit, buffKey) {
  return !!(unit?.buffs?.[buffKey] > 0);
}

function hasAnyBuff(unit) {
  return Object.values(unit?.buffs || {}).some((value) => value > 0);
}

function activeBuffEffects(unit) {
  return Object.keys(unit?.buffs ?? {}).filter(key => hasBuff(unit, key) && buffEffects[key]).map(key => buffEffects[key]);
}

function refreshUnitBuffs(state, unit) {
  if (!state.battle || !unit?.alive) return;
  for (const effect of activeBuffEffects(unit)) effect.refreshed?.(state, unit);
}

function refreshBattleBuffs(state) {
  if (!state.battle) return;
  for (const unit of getAllUnits(state.battle)) refreshUnitBuffs(state, unit);
}

function getControlSide(unit) {
  if (!unit) return null;
  for (const effect of activeBuffEffects(unit)) {
    const side = effect.controlSide?.(unit);
    if (side) return side;
  }
  return unit.side;
}

function isSameSupportCamp(unitA, unitB) {
  if (!(unitA && unitB)) {
    return false;
  }
  return getControlSide(unitA) === getControlSide(unitB);
}

function areHostile(unitA, unitB) {
  if (!(unitA && unitB) || unitA.id === unitB.id) {
    return false;
  }
  return getControlSide(unitA) !== getControlSide(unitB);
}

function getFriendlySupportUnits(state, self, controllerSide = self.side) {
  return getAllUnits(state.battle)
    .filter((unit) => unit.alive)
    .filter((unit) => getControlSide(unit) === controllerSide);
}

function anyTargetHasBuff(state, self, buffKey) {
  return getAllUnits(state.battle)
    .some((unit) => unit.id !== self.id && unit.alive && hasBuff(unit, buffKey));
}

function canUnitBeTargetedBy(attacker, target) {
  if (!(attacker && attacker.alive && target && target.alive) || attacker.id === target.id) {
    return false;
  }
  if (getDisplayConfig(target).combatTargetable === false) {
    return false;
  }
  return activeBuffEffects(target).every(effect => effect.permitsTarget?.(target, getControlSide(attacker)) !== false);
}

function moveUnitToSide(state, unit, nextSide) {
  if (!unit || unit.side === nextSide) {
    return;
  }
  unit.side = nextSide;
}

function removeUnitFromBattle(state, unit) {
  if (!(state?.battle && unit?.id)) {
    return false;
  }
  const beforePlayer = state.battle.playerUnits.length;
  const beforeEnemy = state.battle.enemyUnits.length;
  state.battle.playerUnits = state.battle.playerUnits.filter((current) => current.id !== unit.id);
  state.battle.enemyUnits = state.battle.enemyUnits.filter((current) => current.id !== unit.id);
  return beforePlayer !== state.battle.playerUnits.length || beforeEnemy !== state.battle.enemyUnits.length;
}

function canPlayerCommand(unit) {
  if (!(unit && unit.alive)) {
    return false;
  }
  if (getControlSide(unit) !== "player") {
    return false;
  }
  return getDisplayConfig(unit).playerCommandable !== false;
}

function canEnemyCommand(unit) {
  if (!(unit && unit.alive)) {
    return false;
  }
  const display = getDisplayConfig(unit);
  if (display.enemyAiCommandable === false) {
    return false;
  }
  return getControlSide(unit) === "enemy" || display.enemyLikeForEnemyActor === true;
}

function canEnemyTreatAsPlayerTarget(unit) {
  if (!(unit && unit.alive)) {
    return false;
  }
  if (getControlSide(unit) !== "player") {
    return false;
  }
  return getDisplayConfig(unit).excludedFromEnemyAutoTarget !== true;
}

function getEnemyActorPool(state) {
  return getAllUnits(state.battle).filter((unit) => canEnemyCommand(unit));
}

module.exports = {
  aliveEnemyUnits,
  alivePlayerUnits,
  anyTargetHasBuff,
  areHostile,
  canEnemyCommand,
  canEnemyTreatAsPlayerTarget,
  canPlayerCommand,
  canUnitBeTargetedBy,
  createBuffState,
  findUnit,
  getAllUnits,
  getControlSide,
  getDisplayConfig,
  getEnemyActorPool,
  getFriendlySupportUnits,
  getUnitDefinitionForUnit,
  hasAnyBuff,
  hasBuff,
  instantiateLineup,
  isSameSupportCamp,
  moveUnitToSide,
  pickByPower,
  pickByPriority,
  refreshUnitPresentation,
  removeUnitFromBattle,
  sortByPriority,
  sortBySlot,
  refreshBattleBuffs,
  refreshUnitBuffs,
  updateUnitPresentation,
  unitRoles,
  abilityRoles,
  recordsPlayerAttack,
};
