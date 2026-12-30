const { ruleApi } = require("./battleRules");
const { evaluateBattleState } = require("./campaign");
const { pendingChoice } = require("./encounterRules");
const { pushHistory } = require("./history");
const { beginPlayerTurn } = require("./turn");
const { refreshUnitPresentation } = require("./units");

const choiceRuntime = Object.freeze({
  ...ruleApi, evaluateBattleState, pushHistory, beginPlayerTurn, refreshUnitPresentation,
});

function resolveChoice(state, pending, data) {
  return pending.rule.resolve(choiceRuntime, state, data, pending.value);
}

function resumeChoiceAfter(state, kind) {
  const pending = pendingChoice(state);
  if (!pending) return false;
  pending.value.resumeFlow = { kind };
  return true;
}

module.exports = { resolveChoice, resumeChoiceAfter };
