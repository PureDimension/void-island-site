const { canRevealTip, getTipsForStage } = require("../data/tips");
const { activateNextBattleEvent } = require("./battleEvents");
const { evaluateBattleState, finishResult } = require("./campaign");
const { clone } = require("./common");
const { advanceGuide, currentGuideStep, syncCurrentGuideRules } = require("./guide");
const { pushHistory } = require("./history");

function nextBattleEvent(state) {
  if (state.phase !== "BATTLE" || !state.battle?.eventState?.active) {
    return state;
  }
  const activeEvent = state.battle.eventState.active;
  if (activeEvent.index < activeEvent.pages.length - 1) {
    activeEvent.index += 1;
  } else {
    state.battle.eventState.active = null;
    activateNextBattleEvent(state);
    if (!state.battle.eventState.active) {
      evaluateBattleState(state, "battle-event");
    }
  }
  return state;
}

function giveUp(state) {
  if (!state.pendingDefeat) {
    return state;
  }
  finishResult(state, state.pendingDefeat);
  return state;
}

function undo(state) {
  if (!state.history?.length) {
    return state;
  }
  const previous = clone(state.history[state.history.length - 1]);
  previous.history = state.history.slice(0, -1);
  previous.pendingDefeat = null;
  previous.campaign.revealedTips = clone(state.campaign.revealedTips || {});
  return previous;
}

function revealTip(state, data) {
  if (state.phase !== "BATTLE" || !state.battle) {
    return state;
  }

  const stageId = state.battle.stageId;
  const tipId = data?.tipId;
  const tip = getTipsForStage(stageId).find((item) => item.id === tipId);
  if (!tip || !canRevealTip(state, stageId, tip)) {
    return state;
  }

  const revealedTips = state.campaign.revealedTips || {};
  const currentStageTips = new Set(revealedTips[stageId] || []);
  currentStageTips.add(tipId);
  revealedTips[stageId] = [...currentStageTips];
  state.campaign.revealedTips = revealedTips;
  return state;
}

function guideUndo(state) {
  if (state.phase !== "BATTLE" || !state.battle) {
    return state;
  }
  const step = currentGuideStep(state);
  if (!step || step.mode !== "undo" || !state.battle.guide.checkpoint) {
    return state;
  }

  const restored = clone(state.battle.guide.checkpoint);
  restored.history = [];
  restored.pendingDefeat = null;
  restored.finalResults = null;

  if (restored.battle?.guide) {
    restored.battle.guide.index = Math.min(
      state.battle.guide.index + 1,
      restored.battle.guide.steps.length - 1
    );
    restored.battle.guide.hidden = false;
  }

  restored.rulebook = clone(state.rulebook);
  syncCurrentGuideRules(restored);
  return restored;
}

function nextGuide(state) {
  if (state.phase !== "BATTLE" || !state.battle) {
    return state;
  }
  const step = currentGuideStep(state);
  if (!step || step.mode === "attack" || step.mode === "confirm") {
    return state;
  }
  pushHistory(state);
  advanceGuide(state);
  return state;
}

module.exports = {
  giveUp,
  guideUndo,
  nextBattleEvent,
  nextGuide,
  revealTip,
  undo,
};
