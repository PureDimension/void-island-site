const { GUIDE_SETS } = require("../data/guides");
const { RULE_TEXT } = require("../data/rules");
const { clone, uniquePush } = require("./common");

function createGuideState(stageId) {
  const steps = clone(GUIDE_SETS[stageId] || []);
  return {
    stageId,
    steps,
    index: steps.length > 0 ? 0 : -1,
    hidden: steps.length === 0,
    checkpoint: null,
  };
}

function currentGuideStep(state) {
  const guide = state?.battle?.guide;
  if (!guide || guide.hidden || guide.index < 0) {
    return null;
  }
  return guide.steps[guide.index] || null;
}

function learnRules(state, ruleKeys = []) {
  for (const key of ruleKeys) {
    if (RULE_TEXT[key]) {
      uniquePush(state.rulebook, RULE_TEXT[key]);
    }
  }
}

function syncCurrentGuideRules(state) {
  const step = currentGuideStep(state);
  if (step?.addRules) {
    learnRules(state, step.addRules);
  }
}

function advanceGuide(state) {
  const guide = state?.battle?.guide;
  if (!guide || guide.hidden) {
    return;
  }

  if (guide.index >= guide.steps.length - 1) {
    guide.hidden = true;
    return;
  }

  guide.index += 1;
  syncCurrentGuideRules(state);
}

module.exports = {
  advanceGuide,
  createGuideState,
  currentGuideStep,
  syncCurrentGuideRules,
};
