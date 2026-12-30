const EMPTY_VIEW_HOOKS = {
  inspectorEntries: [],
};

const STANDARD_DISPLAY = {
  mode: "standard",
  manualTargetable: true,
  combatTargetable: true,
  playerCommandable: true,
  enemyAiCommandable: true,
  enemyLikeForPlayerTarget: false,
  enemyLikeForEnemyActor: false,
  excludedFromEnemyAutoTarget: false,
};

function mergeHooks(hooks = {}) {
  return {
    beforeCombat: hooks.beforeCombat || [],
    modifyCombatPower: hooks.modifyCombatPower || [],
    preventCombatDestruction: hooks.preventCombatDestruction || [],
    afterCombat: hooks.afterCombat || [],
    afterCombatResolved: hooks.afterCombatResolved || [],
    onDestroyed: hooks.onDestroyed || [],
    onUnitDestroyed: hooks.onUnitDestroyed || [],
    reviveAfterDestruction: hooks.reviveAfterDestruction || [],
    previewCombatBonus: hooks.previewCombatBonus || [],
  };
}

function defineUnit(config) {
  return {
    ...config,
    tags: config.tags || [],
    activeSkills: config.activeSkills || [],
    display: { ...STANDARD_DISPLAY, ...(config.display || {}) },
    hooks: mergeHooks(config.hooks),
    viewHooks: {
      ...EMPTY_VIEW_HOOKS,
      ...(config.viewHooks || {}),
      inspectorEntries: config.viewHooks?.inspectorEntries || [],
    },
    manualTargetRule: config.manualTargetRule || null,
    runtimeState: config.runtimeState || {},
  };
}

module.exports = { defineUnit, mergeHooks, STANDARD_DISPLAY };
