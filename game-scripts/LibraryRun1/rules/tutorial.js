function currentStep(state) {
  const guide = state.battle.guide;
  return guide.hidden ? null : guide.steps[guide.index];
}

function validateAttack(runtime, state, { attacker, defender }) {
  const step = currentStep(state);
  if (!step) {
    return;
  }

  if (step.mode === "free") {
    return;
  }

  if (step.mode !== "attack") {
    runtime.addLog(state, "guide", "水铃儿轻轻拦住了你：先按当前教导来。");
    return false;
  }

  if (step.requirement?.attackerId === attacker.id && step.requirement?.targetId === defender.id) {
    return;
  }

  runtime.addLog(state, "guide", "水铃儿提醒：先让影子去攻击监视工蜂。");
  return false;
}

const tutorialRules = {
  validateAttack,
  checkpointAttack: (_runtime, state) => currentStep(state)?.mode === "attack",
};

module.exports = { tutorialRules };
