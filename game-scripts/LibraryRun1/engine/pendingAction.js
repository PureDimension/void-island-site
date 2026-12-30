const { clone } = require("./common");
const pendingRules = require("../rules/pendingActions");


function canSkipEnemyAction(action) {
  return !!action && action.sequenceOwner !== "player" &&
    (pendingRules[action.kind]?.canSkip?.(action) ?? true);
}

function createPendingAction(state, action, sequenceOwner) {
  const rule = pendingRules[action.kind];
  if (rule?.begin) return rule.begin(state, action, sequenceOwner);

  return {
    key: `${state.battle.turn}-${action.attackerId}-${action.defenderId}-${action.kind}`,
    sequenceOwner,
    dashed: false,
    ...clone(action),
  };
}

function advancePendingAction(runtime, state, action) {
  return pendingRules[action.kind]?.advance?.(runtime, state, action);
}

module.exports = { advancePendingAction, canSkipEnemyAction, createPendingAction };
