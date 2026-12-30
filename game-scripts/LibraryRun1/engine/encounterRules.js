const { STAGE_DEFS } = require("../data/stages");

function encounterRules(state) {
  return STAGE_DEFS[state.battle?.stageId]?.rules ?? [];
}

function runEncounterPhase(runtime, state, phase, context) {
  for (const rules of encounterRules(state)) rules[phase]?.(runtime, state, context);
}

function decideEncounterRule(runtime, state, phase, context) {
  for (const rules of encounterRules(state)) {
    const result = rules[phase]?.(runtime, state, context);
    if (result !== undefined) return result;
  }
}

function pendingChoice(state) {
  if (state.phase !== "BATTLE" || !state.battle) return null;
  for (const rule of STAGE_DEFS[state.battle.stageId]?.choices ?? []) {
    const value = rule.read(state.battle);
    if (value) return { rule, value };
  }
  return null;
}

module.exports = { decideEncounterRule, pendingChoice, runEncounterPhase };
